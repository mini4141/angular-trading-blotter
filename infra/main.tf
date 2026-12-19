provider "azurerm" {
  features {
    resource_group {
      prevent_deletion_if_contains_resources = false
    }
  }
  subscription_id = var.subscription_id
}

locals {
  name   = "angular-trading-blotter"
  suffix = substr(md5("${var.subscription_id}-${local.name}"), 0, 6)
  tags = {
    Project   = local.name
    Ephemeral = "true"
    ManagedBy = "terraform"
    Owner     = "alvieirvansyah"
  }
}

resource "azurerm_resource_group" "rg" {
  name     = "rg-${local.name}"
  location = var.location
  tags     = local.tags
}

resource "azurerm_log_analytics_workspace" "law" {
  name                = "law-atb-${local.suffix}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  sku                 = "PerGB2018"
  retention_in_days   = 30 # PerGB2018 minimum; the workspace is deleted with the group
  daily_quota_gb      = 1
  tags                = local.tags
}

resource "azurerm_container_registry" "acr" {
  name                = "acratb${local.suffix}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  sku                 = "Basic"
  admin_enabled       = true
  tags                = local.tags
}

# Static website ($web) for the shell (/) and the order-ticket remote (/order-ticket/).
resource "azurerm_storage_account" "web" {
  name                     = "statb${local.suffix}"
  resource_group_name      = azurerm_resource_group.rg.name
  location                 = azurerm_resource_group.rg.location
  account_tier             = "Standard"
  account_replication_type = "LRS"
  min_tls_version          = "TLS1_2"
  tags                     = local.tags
}

resource "azurerm_storage_account_static_website" "web" {
  storage_account_id = azurerm_storage_account.web.id
  index_document     = "index.html"
  error_404_document = "index.html"
}

# VNet-integrated environment: Redis needs TCP ingress, and Cosmos DB accepts traffic only from this subnet
# (service endpoint + VNet rule, no public access). No NAT gateway: default outbound access only.
resource "azurerm_virtual_network" "vnet" {
  name                = "vnet-atb"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  address_space       = ["10.50.0.0/16"]
  tags                = local.tags
}

resource "azurerm_subnet" "aca" {
  name                 = "snet-aca"
  resource_group_name  = azurerm_resource_group.rg.name
  virtual_network_name = azurerm_virtual_network.vnet.name
  address_prefixes     = ["10.50.0.0/23"]
  service_endpoint {
    service = "Microsoft.AzureCosmosDB"
  }
  delegation {
    name = "aca"
    service_delegation {
      name    = "Microsoft.App/environments"
      actions = ["Microsoft.Network/virtualNetworks/subnets/join/action"]
    }
  }
}

resource "azurerm_container_app_environment" "env" {
  name                       = "cae-atb"
  resource_group_name        = azurerm_resource_group.rg.name
  location                   = azurerm_resource_group.rg.location
  logs_destination           = "log-analytics"
  log_analytics_workspace_id = azurerm_log_analytics_workspace.law.id
  infrastructure_subnet_id   = azurerm_subnet.aca.id
  workload_profile {
    name                  = "Consumption"
    workload_profile_type = "Consumption"
  }
  tags = local.tags
  lifecycle {
    ignore_changes = [infrastructure_resource_group_name]
  }
}

# Cosmos DB for MongoDB (RU, serverless). Reachable only from the Container Apps subnet.
resource "azurerm_cosmosdb_account" "mongo" {
  name                              = "cosmos-atb-${local.suffix}"
  resource_group_name               = azurerm_resource_group.rg.name
  location                          = azurerm_resource_group.rg.location
  offer_type                        = "Standard"
  kind                              = "MongoDB"
  mongo_server_version              = "7.0"
  public_network_access_enabled     = true
  is_virtual_network_filter_enabled = true
  automatic_failover_enabled        = false
  local_authentication_enabled      = true
  tags                              = local.tags

  capabilities { name = "EnableServerless" }
  capabilities { name = "EnableMongo" }
  # Server-side retries instead of 429s to the driver while the 50,000-row seed runs.
  capabilities { name = "DisableRateLimitingResponses" }

  consistency_policy { consistency_level = "Session" }
  geo_location {
    location          = azurerm_resource_group.rg.location
    failover_priority = 0
    zone_redundant    = false
  }
  backup {
    type                = "Periodic"
    interval_in_minutes = 1440
    retention_in_hours  = 8
    storage_redundancy  = "Local"
  }
  virtual_network_rule { id = azurerm_subnet.aca.id }
}

resource "azurerm_cosmosdb_mongo_database" "blotter" {
  name                = "blotter"
  resource_group_name = azurerm_resource_group.rg.name
  account_name        = azurerm_cosmosdb_account.mongo.name
}

resource "azurerm_cosmosdb_mongo_collection" "instruments" {
  name                = "instruments"
  resource_group_name = azurerm_resource_group.rg.name
  account_name        = azurerm_cosmosdb_account.mongo.name
  database_name       = azurerm_cosmosdb_mongo_database.blotter.name
  index {
    keys   = ["_id"]
    unique = true
  }
}

# GET /orders sorts by ts: Cosmos DB needs an index for every sort key.
resource "azurerm_cosmosdb_mongo_collection" "orders" {
  name                = "orders"
  resource_group_name = azurerm_resource_group.rg.name
  account_name        = azurerm_cosmosdb_account.mongo.name
  database_name       = azurerm_cosmosdb_mongo_database.blotter.name
  index {
    keys   = ["_id"]
    unique = true
  }
  index {
    keys = ["ts"]
  }
}
