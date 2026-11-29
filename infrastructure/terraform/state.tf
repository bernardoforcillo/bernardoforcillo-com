# ---------------------------------------------------------------------------
# Remote state
# ---------------------------------------------------------------------------
# The bucket the gcs backend in versions.tf reads and writes. It had to exist
# before the backend could, so it was created by hand and imported here; from
# now on it is managed like everything else.
import {
  to = google_storage_bucket.terraform_states
  id = "bernardoforcillo-terraform-states"
}

resource "google_storage_bucket" "terraform_states" {
  name     = "bernardoforcillo-terraform-states"
  location = var.region

  # State can hold secrets: no public access, IAM only, and every past version
  # kept so a bad apply can be rolled back.
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"

  versioning {
    enabled = true
  }

  # Deleting this bucket deletes the record of every resource in the project.
  lifecycle {
    prevent_destroy = true
  }
}
