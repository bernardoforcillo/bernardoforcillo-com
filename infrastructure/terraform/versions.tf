terraform {
  required_version = ">= 1.7"

  # State lives in a private, versioned bucket, never in git: it can hold
  # secrets, and a shared remote copy is what locking protects. The bucket
  # was created by hand, since it has to exist before this config can run.
  backend "gcs" {
    bucket = "bernardoforcillo-terraform-states"
    prefix = "bernardoforcillo-com"
  }

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 6.0"
    }
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}
