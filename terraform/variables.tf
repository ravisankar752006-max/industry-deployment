variable "aws_region" {
  description = "AWS Deployment Region"
  type        = string
  default     = "us-east-1"
}

variable "vpc_cidr" {
  description = "VPC CIDR Block"
  type        = string
  default     = "10.0.0.0/16"
}

variable "environment" {
  description = "Deployment Environment"
  type        = string
  default     = "production"
}

variable "instance_type" {
  description = "EC2 Instance Type for Auto Scaling Group workers"
  type        = string
  default     = "t3.micro"
}

variable "ami_id" {
  description = "Amazon Linux 2 AMI ID"
  type        = string
  default     = "ami-0c7217cdde317cfec" # Standard Amazon Linux 2 AMI in us-east-1
}
