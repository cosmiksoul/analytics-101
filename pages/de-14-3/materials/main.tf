terraform {
  required_version = ">= 1.9.0, < 2.0.0"
  required_providers {
    local = {
      source  = "hashicorp/local"
      version = "2.5.3"
    }
  }
}

variable "edition" {
  type    = string
  default = "v1"
  validation {
    condition     = contains(["v1", "v2"], var.edition)
    error_message = "Choose v1 or v2."
  }
}

resource "local_file" "receipt" {
  filename        = "${path.module}/de-demo-${var.edition}.txt"
  content         = "shop=17\nday=2026-03-08\n"
  file_permission = "0600"
}
