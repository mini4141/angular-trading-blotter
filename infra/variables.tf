variable "subscription_id" {
  type        = string
  description = "Subscription from `az account show`, passed by scripts/deploy.sh."
}

variable "location" {
  type    = string
  default = "southeastasia"
}

variable "deploy_apps" {
  type        = bool
  default     = false
  description = "Stage 1 (false) creates the platform; stage 2 (true) adds the container apps once the images are in ACR."
}

variable "image_tag" {
  type    = string
  default = "v1"
}

variable "tick_rate" {
  type    = number
  default = 10000
}
