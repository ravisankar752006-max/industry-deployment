output "alb_dns_name" {
  description = "The DNS Name of the Application Load Balancer"
  value       = aws_lb.application_load_balancer.dns_name
}

output "vpc_id" {
  description = "ID of the VPC created"
  value       = aws_vpc.main_vpc.id
}

output "autoscaling_group_name" {
  description = "Name of the Auto Scaling Group"
  value       = aws_autoscaling_group.app_asg.name
}
