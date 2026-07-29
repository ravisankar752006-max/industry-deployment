# Industry-Oriented Cloud-Based Web Application Deployment and Scaling

![Cloud Architecture](https://img.shields.io/badge/AWS-Multi--AZ-blue?logo=amazon-aws)
![Docker](https://img.shields.io/badge/Docker-Multi--Stage-blue?logo=docker)
![Kubernetes](https://img.shields.io/badge/Kubernetes-HPA-blue?logo=kubernetes)
![Terraform](https://img.shields.io/badge/Terraform-IaC-purple?logo=terraform)
![Prometheus](https://img.shields.io/badge/Monitoring-Prometheus%20%26%20Grafana-orange?logo=prometheus)

A production-grade, highly scalable, automated cloud deployment architecture for enterprise web applications. Designed to solve common industry challenges like downtime, manual deployments, and unmonitored traffic spikes.

---

## 🌟 Executive Summary & Problem Statement

Companies deploying web applications to cloud environments often face severe operational bottlenecks:
- **Downtime during updates**: Lack of zero-downtime rolling deployments.
- **Poor Scalability**: Manual server provisioning failing under unexpected high user traffic.
- **Observability Gaps**: Inability to track request latency (p95/p99), CPU bottlenecks, or cache hit ratios in real time.

### Solution Architecture
This repository implements an automated, self-healing, multi-AZ cloud deployment infrastructure featuring:
1. **Multi-Stage Containerization** with Docker security best practices.
2. **Horizontal Pod Autoscaling (HPA)** scaling replicas dynamically from 2 to 10 based on CPU/RAM thresholds.
3. **Nginx High-Performance Load Balancing** distributing incoming web traffic across healthy node replicas.
4. **Redis Distributed Caching Layer** maintaining sub-20ms latency and offloading database reads.
5. **Infrastructure as Code (IaC)** using Terraform for multi-AZ VPC, subnets, ALB, and Auto Scaling Groups (ASG).
6. **Automated CI/CD Pipeline** via GitHub Actions for automated linting, container builds, security scans, and rolling updates.
7. **Full-Stack Observability** with Prometheus scraping custom metrics (`/metrics`) and Grafana visual dashboards.

---

## 📐 Architecture Diagram

```mermaid
graph TD
    Client[Web Browser / External Clients] --> ALB[Nginx Reverse Proxy / AWS ALB]
    
    subgraph AWS Cloud Multi-AZ Cluster / Kubernetes Node Group
        ALB -->|Round-Robin / Least Conn| App1[Web App Replica 1]
        ALB -->|Round-Robin / Least Conn| App2[Web App Replica 2]
        ALB -->|HPA Auto-Scaled| App3[Web App Replica N]
        
        App1 --> Redis[(Redis Cache Service)]
        App2 --> Redis
        App3 --> Redis
    end

    subgraph Observability Stack
        Prometheus[Prometheus Metrics Engine] -->|Scrape /metrics| App1
        Prometheus -->|Scrape /metrics| App2
        Prometheus -->|Scrape /metrics| App3
        Grafana[Grafana Dashboard Panel] -->|Query| Prometheus
    end

    subgraph CI/CD Pipeline
        GitRepo[Git Repository] -->|Push/PR| GHA[GitHub Actions]
        GHA -->|Build & Scan| DockerHub[Docker Container Registry]
        DockerHub -->|Rolling Deploy| App1
    end
```

---

## 📁 Repository Structure

```
├── server.js                      # Express backend with Prometheus telemetry & stress endpoint
├── package.json                   # Dependencies and scripts
├── Dockerfile                     # Multi-stage container build with non-root security user
├── docker-compose.yml             # Local multi-container orchestration stack
├── public/
│   ├── index.html                 # Modern cloud dashboard visualizer
│   ├── style.css                  # Custom glassmorphic CSS styling
│   └── app.js                     # Dynamic telemetry, node topology & load generator script
├── nginx/
│   └── nginx.conf                 # Upstream reverse proxy & load balancer config
├── k8s/
│   ├── deployment.yaml            # Kubernetes deployment with rolling update & health probes
│   ├── service.yaml               # ClusterIP service definitions
│   ├── ingress.yaml               # Nginx Ingress routing specification
│   └── hpa.yaml                   # HorizontalPodAutoscaler (CPU Target 60%)
├── terraform/
│   ├── main.tf                    # AWS VPC, Subnets, ALB, Security Groups & ASG
│   ├── variables.tf               # Terraform input parameters
│   └── outputs.tf                 # Cluster DNS & VPC outputs
├── monitoring/
│   ├── prometheus.yml             # Prometheus scrape target configuration
│   └── grafana/
│       └── provisioning/          # Datasource & Dashboard automated provisioning
├── .github/workflows/
│   └── deploy.yml                 # CI/CD pipeline for GitHub Actions
└── README.md                      # Industry cloud deployment manual
```

---

## 🚀 Quick Start Guide

### 1. Local Run (Standalone Node Server)
```bash
# Install dependencies
npm install

# Start development server
npm start
# Access Dashboard at http://localhost:3000
```

### 2. Multi-Container Orchestration (Docker Compose)
Launch the complete stack including Web App replicas, Nginx Load Balancer, Redis, Prometheus, and Grafana:
```bash
docker compose up --build -d
```
Access points:
- **Web App Load Balancer**: [http://localhost:80](http://localhost:80)
- **Prometheus Metrics Engine**: [http://localhost:9090](http://localhost:9090)
- **Grafana Visual Dashboards**: [http://localhost:3001](http://localhost:3001) *(User: admin, Pass: admin)*

### 3. Kubernetes Deployment (HPA & Rolling Updates)
Deploy to any local or cloud Kubernetes cluster (Minikube / EKS / GKE / AKS):
```bash
# Apply Service and Deployment manifests
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl apply -f k8s/ingress.yaml
kubectl apply -f k8s/hpa.yaml

# Verify pod status and autoscaling
kubectl get pods -w
kubectl get hpa
```

### 4. Infrastructure Provisioning via Terraform (AWS)
Provision cloud infrastructure (VPC, Multi-AZ subnets, ALB, Auto-Scaling Group):
```bash
cd terraform
terraform init
terraform plan
terraform apply -auto-approve
```

---

## 📊 Observability & Telemetry Endpoints

- **Health Check**: `GET /healthz` (Used by AWS ALB & Kubernetes Liveness Probe)
- **Readiness Check**: `GET /readyz` (Verifies Redis cache connectivity & system readiness)
- **Prometheus Metrics**: `GET /metrics` (Exposes custom counters, gauges, and latency histograms)
- **Stress Test Simulator**: `POST /api/load` (Injects CPU load to trigger HPA autoscaling)

---

## 🛡️ DevOps Best Practices Implemented

- **Zero-Downtime Deployments**: Configured `RollingUpdate` with `maxSurge: 1` and `maxUnavailable: 0`.
- **Security Hardening**: Docker container runs under unprivileged non-root user `clouduser` (UID 1001).
- **Elastic Auto-Scaling**: Automatic horizontal pod expansion when average CPU exceeds 60%.
- **Resilient Caching**: Fallback from Redis distributed cache to local memory cache if connection is interrupted.
