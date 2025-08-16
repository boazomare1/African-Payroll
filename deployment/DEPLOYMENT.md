# 🚀 Deployment Guide

## Overview

This guide covers deploying the African Payroll Management System to various environments including development, staging, and production.

## 🐳 Docker Deployment

### Prerequisites
- Docker Engine 20.10+
- Docker Compose 2.0+
- At least 4GB RAM available

### Quick Start with Docker Compose

1. **Clone and Navigate**
   ```bash
   git clone <repository-url>
   cd african-payroll-app
   ```

2. **Environment Configuration**
   ```bash
   # Copy environment files
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   
   # Edit backend environment
   nano backend/.env
   ```

3. **Start Services**
   ```bash
   # Start all services
   docker-compose up -d
   
   # Check status
   docker-compose ps
   
   # View logs
   docker-compose logs -f
   ```

4. **Access Application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - MongoDB: localhost:27017

### Docker Compose Configuration

```yaml
# docker-compose.yml
version: '3.8'

services:
  mongodb:
    image: mongo:6.0
    container_name: african-payroll-mongodb
    restart: unless-stopped
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: password123
      MONGO_INITDB_DATABASE: african-payroll
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db
      - ./deployment/mongodb/init:/docker-entrypoint-initdb.d
    networks:
      - african-payroll-network

  redis:
    image: redis:7-alpine
    container_name: african-payroll-redis
    restart: unless-stopped
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    networks:
      - african-payroll-network

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: african-payroll-backend
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - MONGODB_URI=mongodb://admin:password123@mongodb:27017/african-payroll?authSource=admin
      - REDIS_URL=redis://redis:6379
    ports:
      - "5000:5000"
    depends_on:
      - mongodb
      - redis
    volumes:
      - ./backend/uploads:/app/uploads
      - ./backend/logs:/app/logs
    networks:
      - african-payroll-network

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: african-payroll-frontend
    restart: unless-stopped
    ports:
      - "3000:80"
    depends_on:
      - backend
    environment:
      - REACT_APP_API_URL=http://localhost:5000
    networks:
      - african-payroll-network

  nginx:
    image: nginx:alpine
    container_name: african-payroll-nginx
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./deployment/nginx/nginx.conf:/etc/nginx/nginx.conf
      - ./deployment/nginx/ssl:/etc/nginx/ssl
    depends_on:
      - frontend
      - backend
    networks:
      - african-payroll-network

volumes:
  mongodb_data:
  redis_data:

networks:
  african-payroll-network:
    driver: bridge
```

### Individual Docker Images

#### Backend Dockerfile
```dockerfile
# backend/Dockerfile
FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy source code
COPY . .

# Create necessary directories
RUN mkdir -p uploads logs

# Set permissions
RUN chown -R node:node /app
USER node

# Expose port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node healthcheck.js

# Start application
CMD ["npm", "start"]
```

#### Frontend Dockerfile
```dockerfile
# frontend/Dockerfile
FROM node:18-alpine AS builder

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy source code
COPY . .

# Build application
RUN npm run build

# Production stage
FROM nginx:alpine

# Copy built files
COPY --from=builder /app/build /usr/share/nginx/html

# Copy nginx configuration
COPY deployment/nginx/nginx.conf /etc/nginx/nginx.conf

# Expose port
EXPOSE 80

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
```

## ☸️ Kubernetes Deployment

### Prerequisites
- Kubernetes cluster 1.24+
- kubectl configured
- Helm 3.8+ (optional)

### Namespace Setup
```bash
# Create namespace
kubectl create namespace african-payroll

# Set context
kubectl config set-context --current --namespace=african-payroll
```

### ConfigMaps and Secrets

#### ConfigMap
```yaml
# deployment/k8s/configmap.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: african-payroll-config
  namespace: african-payroll
data:
  NODE_ENV: "production"
  PORT: "5000"
  MONGODB_URI: "mongodb://mongodb-service:27017/african-payroll"
  REDIS_URL: "redis://redis-service:6379"
  JWT_EXPIRES_IN: "7d"
  FRONTEND_URL: "https://african-payroll.com"
```

#### Secrets
```yaml
# deployment/k8s/secrets.yaml
apiVersion: v1
kind: Secret
metadata:
  name: african-payroll-secrets
  namespace: african-payroll
type: Opaque
data:
  JWT_SECRET: <base64-encoded-jwt-secret>
  MONGODB_USERNAME: <base64-encoded-username>
  MONGODB_PASSWORD: <base64-encoded-password>
  MPESA_CONSUMER_KEY: <base64-encoded-key>
  MPESA_CONSUMER_SECRET: <base64-encoded-secret>
  KRA_API_KEY: <base64-encoded-kra-key>
```

### MongoDB Deployment
```yaml
# deployment/k8s/mongodb.yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: mongodb
  namespace: african-payroll
spec:
  serviceName: mongodb-service
  replicas: 1
  selector:
    matchLabels:
      app: mongodb
  template:
    metadata:
      labels:
        app: mongodb
    spec:
      containers:
      - name: mongodb
        image: mongo:6.0
        ports:
        - containerPort: 27017
        env:
        - name: MONGO_INITDB_ROOT_USERNAME
          valueFrom:
            secretKeyRef:
              name: african-payroll-secrets
              key: MONGODB_USERNAME
        - name: MONGO_INITDB_ROOT_PASSWORD
          valueFrom:
            secretKeyRef:
              name: african-payroll-secrets
              key: MONGODB_PASSWORD
        volumeMounts:
        - name: mongodb-data
          mountPath: /data/db
  volumeClaimTemplates:
  - metadata:
      name: mongodb-data
    spec:
      accessModes: ["ReadWriteOnce"]
      resources:
        requests:
          storage: 10Gi
---
apiVersion: v1
kind: Service
metadata:
  name: mongodb-service
  namespace: african-payroll
spec:
  selector:
    app: mongodb
  ports:
  - port: 27017
    targetPort: 27017
  clusterIP: None
```

### Backend Deployment
```yaml
# deployment/k8s/backend.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: backend
  namespace: african-payroll
spec:
  replicas: 3
  selector:
    matchLabels:
      app: backend
  template:
    metadata:
      labels:
        app: backend
    spec:
      containers:
      - name: backend
        image: african-payroll-backend:latest
        ports:
        - containerPort: 5000
        envFrom:
        - configMapRef:
            name: african-payroll-config
        - secretRef:
            name: african-payroll-secrets
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 5000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 5000
          initialDelaySeconds: 5
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: backend-service
  namespace: african-payroll
spec:
  selector:
    app: backend
  ports:
  - port: 5000
    targetPort: 5000
  type: ClusterIP
```

### Frontend Deployment
```yaml
# deployment/k8s/frontend.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: frontend
  namespace: african-payroll
spec:
  replicas: 2
  selector:
    matchLabels:
      app: frontend
  template:
    metadata:
      labels:
        app: frontend
    spec:
      containers:
      - name: frontend
        image: african-payroll-frontend:latest
        ports:
        - containerPort: 80
        resources:
          requests:
            memory: "128Mi"
            cpu: "100m"
          limits:
            memory: "256Mi"
            cpu: "200m"
        livenessProbe:
          httpGet:
            path: /
            port: 80
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /
            port: 80
          initialDelaySeconds: 5
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: frontend-service
  namespace: african-payroll
spec:
  selector:
    app: frontend
  ports:
  - port: 80
    targetPort: 80
  type: ClusterIP
```

### Ingress Configuration
```yaml
# deployment/k8s/ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: african-payroll-ingress
  namespace: african-payroll
  annotations:
    nginx.ingress.kubernetes.io/rewrite-target: /
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
spec:
  tls:
  - hosts:
    - african-payroll.com
    - api.african-payroll.com
    secretName: african-payroll-tls
  rules:
  - host: african-payroll.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: frontend-service
            port:
              number: 80
  - host: api.african-payroll.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: backend-service
            port:
              number: 5000
```

### Horizontal Pod Autoscaler
```yaml
# deployment/k8s/hpa.yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: backend-hpa
  namespace: african-payroll
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: backend
  minReplicas: 3
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

## ☁️ Cloud Deployment

### AWS Deployment

#### EKS Setup
```bash
# Create EKS cluster
eksctl create cluster \
  --name african-payroll \
  --region us-east-1 \
  --nodegroup-name standard-workers \
  --node-type t3.medium \
  --nodes 3 \
  --nodes-min 1 \
  --nodes-max 4 \
  --managed
```

#### RDS MongoDB
```bash
# Create RDS instance (if using MongoDB Atlas, skip this)
aws rds create-db-instance \
  --db-instance-identifier african-payroll-mongodb \
  --db-instance-class db.t3.micro \
  --engine mongodb \
  --master-username admin \
  --master-user-password <password> \
  --allocated-storage 20
```

#### ECR Setup
```bash
# Create ECR repositories
aws ecr create-repository --repository-name african-payroll-backend
aws ecr create-repository --repository-name african-payroll-frontend

# Get login token
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com

# Tag and push images
docker tag african-payroll-backend:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/african-payroll-backend:latest
docker tag african-payroll-frontend:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/african-payroll-frontend:latest

docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/african-payroll-backend:latest
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/african-payroll-frontend:latest
```

### Azure Deployment

#### AKS Setup
```bash
# Create resource group
az group create --name african-payroll-rg --location eastus

# Create AKS cluster
az aks create \
  --resource-group african-payroll-rg \
  --name african-payroll-aks \
  --node-count 3 \
  --enable-addons monitoring \
  --generate-ssh-keys
```

#### Azure Container Registry
```bash
# Create ACR
az acr create --resource-group african-payroll-rg --name africanpayrollacr --sku Basic

# Login to ACR
az acr login --name africanpayrollacr

# Tag and push images
docker tag african-payroll-backend:latest africanpayrollacr.azurecr.io/african-payroll-backend:latest
docker tag african-payroll-frontend:latest africanpayrollacr.azurecr.io/african-payroll-frontend:latest

docker push africanpayrollacr.azurecr.io/african-payroll-backend:latest
docker push africanpayrollacr.azurecr.io/african-payroll-frontend:latest
```

### Google Cloud Deployment

#### GKE Setup
```bash
# Create GKE cluster
gcloud container clusters create african-payroll-cluster \
  --zone us-central1-a \
  --num-nodes 3 \
  --enable-autoscaling \
  --min-nodes 1 \
  --max-nodes 5
```

#### Container Registry
```bash
# Configure docker for GCR
gcloud auth configure-docker

# Tag and push images
docker tag african-payroll-backend:latest gcr.io/<project-id>/african-payroll-backend:latest
docker tag african-payroll-frontend:latest gcr.io/<project-id>/african-payroll-frontend:latest

docker push gcr.io/<project-id>/african-payroll-backend:latest
docker push gcr.io/<project-id>/african-payroll-frontend:latest
```

## 🔧 Environment Configuration

### Development Environment
```bash
# backend/.env.development
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/african-payroll-dev
JWT_SECRET=dev-secret-key
FRONTEND_URL=http://localhost:3000
LOG_LEVEL=debug
```

### Staging Environment
```bash
# backend/.env.staging
NODE_ENV=staging
PORT=5000
MONGODB_URI=mongodb://staging-mongodb:27017/african-payroll-staging
JWT_SECRET=staging-secret-key
FRONTEND_URL=https://staging.africanpayroll.com
LOG_LEVEL=info
```

### Production Environment
```bash
# backend/.env.production
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb://production-mongodb:27017/african-payroll
JWT_SECRET=production-secret-key
FRONTEND_URL=https://africanpayroll.com
LOG_LEVEL=warn
```

## 📊 Monitoring and Logging

### Prometheus Configuration
```yaml
# deployment/monitoring/prometheus-config.yaml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'african-payroll-backend'
    static_configs:
      - targets: ['backend-service:5000']
    metrics_path: '/metrics'
    scrape_interval: 5s

  - job_name: 'african-payroll-frontend'
    static_configs:
      - targets: ['frontend-service:80']
    metrics_path: '/metrics'
    scrape_interval: 15s
```

### Grafana Dashboard
```json
{
  "dashboard": {
    "title": "African Payroll Dashboard",
    "panels": [
      {
        "title": "API Response Time",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(http_request_duration_seconds_sum[5m])",
            "legendFormat": "{{method}} {{route}}"
          }
        ]
      },
      {
        "title": "Active Users",
        "type": "stat",
        "targets": [
          {
            "expr": "sum(active_users_total)"
          }
        ]
      }
    ]
  }
}
```

## 🔒 Security Configuration

### SSL/TLS Setup
```bash
# Generate self-signed certificate (development only)
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout deployment/nginx/ssl/nginx.key \
  -out deployment/nginx/ssl/nginx.crt

# Production: Use Let's Encrypt or commercial CA
certbot certonly --webroot -w /var/www/html -d africanpayroll.com
```

### Network Policies
```yaml
# deployment/k8s/network-policies.yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: backend-network-policy
  namespace: african-payroll
spec:
  podSelector:
    matchLabels:
      app: backend
  policyTypes:
  - Ingress
  - Egress
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          name: african-payroll
    ports:
    - protocol: TCP
      port: 5000
  egress:
  - to:
    - namespaceSelector:
        matchLabels:
          name: african-payroll
    ports:
    - protocol: TCP
      port: 27017
    - protocol: TCP
      port: 6379
```

## 🚀 Deployment Scripts

### Automated Deployment
```bash
#!/bin/bash
# deployment/deploy.sh

set -e

ENVIRONMENT=$1
VERSION=$2

if [ -z "$ENVIRONMENT" ] || [ -z "$VERSION" ]; then
  echo "Usage: ./deploy.sh <environment> <version>"
  exit 1
fi

echo "Deploying African Payroll v$VERSION to $ENVIRONMENT..."

# Update images
kubectl set image deployment/backend backend=african-payroll-backend:$VERSION -n african-payroll
kubectl set image deployment/frontend frontend=african-payroll-frontend:$VERSION -n african-payroll

# Wait for rollout
kubectl rollout status deployment/backend -n african-payroll
kubectl rollout status deployment/frontend -n african-payroll

echo "Deployment completed successfully!"
```

### Health Check Script
```bash
#!/bin/bash
# deployment/health-check.sh

FRONTEND_URL="https://africanpayroll.com"
API_URL="https://api.africanpayroll.com"

echo "Checking application health..."

# Check frontend
echo "Frontend: $FRONTEND_URL"
if curl -f -s $FRONTEND_URL > /dev/null; then
  echo "✅ Frontend is healthy"
else
  echo "❌ Frontend is down"
  exit 1
fi

# Check API
echo "API: $API_URL/health"
if curl -f -s $API_URL/health > /dev/null; then
  echo "✅ API is healthy"
else
  echo "❌ API is down"
  exit 1
fi

echo "🎉 All services are healthy!"
```

## 📋 Deployment Checklist

### Pre-deployment
- [ ] Environment variables configured
- [ ] Database migrations tested
- [ ] SSL certificates valid
- [ ] Load balancer configured
- [ ] Monitoring setup complete

### Deployment
- [ ] Database backup created
- [ ] New images built and tested
- [ ] Kubernetes manifests updated
- [ ] Rolling update initiated
- [ ] Health checks passing

### Post-deployment
- [ ] Application functionality verified
- [ ] Performance metrics monitored
- [ ] Error logs reviewed
- [ ] User acceptance testing completed
- [ ] Rollback plan ready if needed

## 🆘 Troubleshooting

### Common Issues

#### Database Connection
```bash
# Check MongoDB connectivity
kubectl exec -it <mongodb-pod> -- mongo --host mongodb-service --port 27017

# Check connection logs
kubectl logs deployment/backend -f
```

#### Image Pull Issues
```bash
# Check image pull status
kubectl describe pod <pod-name>

# Verify image exists
docker images | grep african-payroll
```

#### Service Discovery
```bash
# Check service endpoints
kubectl get endpoints -n african-payroll

# Test service connectivity
kubectl run test-pod --image=busybox --rm -it -- nslookup backend-service
```

### Rollback Procedures
```bash
# Rollback to previous version
kubectl rollout undo deployment/backend -n african-payroll
kubectl rollout undo deployment/frontend -n african-payroll

# Check rollback status
kubectl rollout status deployment/backend -n african-payroll
kubectl rollout status deployment/frontend -n african-payroll
```

## 📚 Additional Resources

- [Kubernetes Documentation](https://kubernetes.io/docs/)
- [Docker Documentation](https://docs.docker.com/)
- [Helm Documentation](https://helm.sh/docs/)
- [AWS EKS Documentation](https://docs.aws.amazon.com/eks/)
- [Azure AKS Documentation](https://docs.microsoft.com/en-us/azure/aks/)
- [Google GKE Documentation](https://cloud.google.com/kubernetes-engine/docs/) 