locals {
  registry   = azurerm_container_registry.acr.login_server
  web_origin = trimsuffix(azurerm_storage_account.web.primary_web_endpoint, "/")
}

# Redis as a container app with internal TCP ingress (redis:6379 inside the environment).
resource "azurerm_container_app" "redis" {
  count                        = var.deploy_apps ? 1 : 0
  name                         = "redis"
  resource_group_name          = azurerm_resource_group.rg.name
  container_app_environment_id = azurerm_container_app_environment.env.id
  revision_mode                = "Single"
  workload_profile_name        = "Consumption"
  tags                         = local.tags
  ingress {
    external_enabled = false
    transport        = "tcp"
    target_port      = 6379
    exposed_port     = 6379
    traffic_weight {
      latest_revision = true
      percentage      = 100
    }
  }
  template {
    min_replicas = 1
    max_replicas = 1
    container {
      name    = "redis"
      image   = "docker.io/library/redis:7.4-alpine"
      cpu     = 0.25
      memory  = "0.5Gi"
      command = ["redis-server", "--save", "", "--appendonly", "no"]
    }
  }
}

resource "azurerm_container_app" "gateway" {
  count                        = var.deploy_apps ? 1 : 0
  name                         = "gateway"
  resource_group_name          = azurerm_resource_group.rg.name
  container_app_environment_id = azurerm_container_app_environment.env.id
  revision_mode                = "Single"
  workload_profile_name        = "Consumption"
  tags                         = local.tags
  secret {
    name  = "acr-password"
    value = azurerm_container_registry.acr.admin_password
  }
  secret {
    name  = "mongo-url"
    value = azurerm_cosmosdb_account.mongo.primary_mongodb_connection_string
  }
  registry {
    server               = local.registry
    username             = azurerm_container_registry.acr.admin_username
    password_secret_name = "acr-password"
  }
  ingress {
    external_enabled = true
    target_port      = 3000
    transport        = "auto" # HTTP/1.1 with WebSocket upgrade
    traffic_weight {
      latest_revision = true
      percentage      = 100
    }
  }
  template {
    min_replicas = 1
    max_replicas = 1
    container {
      name   = "gateway"
      image  = "${local.registry}/atb/gateway:${var.image_tag}"
      cpu    = 0.5
      memory = "1Gi"
      env {
        name        = "MONGO_URL"
        secret_name = "mongo-url"
      }
      env {
        name  = "MONGO_DB"
        value = azurerm_cosmosdb_mongo_database.blotter.name
      }
      env {
        name  = "REDIS_URL"
        value = "redis://redis:6379"
      }
      env {
        name  = "CORS_ORIGIN"
        value = local.web_origin
      }
      liveness_probe {
        transport               = "HTTP"
        port                    = 3000
        path                    = "/healthz"
        initial_delay           = 20
        interval_seconds        = 15
        failure_count_threshold = 6
      }
    }
  }
  depends_on = [azurerm_container_app.redis, azurerm_cosmosdb_mongo_collection.orders, azurerm_cosmosdb_mongo_collection.instruments]
}

resource "azurerm_container_app" "simulator" {
  count                        = var.deploy_apps ? 1 : 0
  name                         = "simulator"
  resource_group_name          = azurerm_resource_group.rg.name
  container_app_environment_id = azurerm_container_app_environment.env.id
  revision_mode                = "Single"
  workload_profile_name        = "Consumption"
  tags                         = local.tags
  secret {
    name  = "acr-password"
    value = azurerm_container_registry.acr.admin_password
  }
  registry {
    server               = local.registry
    username             = azurerm_container_registry.acr.admin_username
    password_secret_name = "acr-password"
  }
  template {
    min_replicas = 1
    max_replicas = 1
    container {
      name   = "simulator"
      image  = "${local.registry}/atb/simulator:${var.image_tag}"
      cpu    = 0.5
      memory = "1Gi"
      env {
        name  = "REDIS_URL"
        value = "redis://redis:6379"
      }
      env {
        name  = "TICK_RATE"
        value = tostring(var.tick_rate)
      }
    }
  }
  depends_on = [azurerm_container_app.redis]
}
