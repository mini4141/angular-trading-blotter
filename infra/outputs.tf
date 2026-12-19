output "resource_group" { value = azurerm_resource_group.rg.name }
output "acr_name" { value = azurerm_container_registry.acr.name }
output "acr_login_server" { value = azurerm_container_registry.acr.login_server }
output "storage_account" { value = azurerm_storage_account.web.name }
output "web_url" { value = azurerm_storage_account.web.primary_web_endpoint }
output "cosmos_account" { value = azurerm_cosmosdb_account.mongo.name }
output "law_customer_id" { value = azurerm_log_analytics_workspace.law.workspace_id }
output "gateway_url" { value = var.deploy_apps ? "https://${azurerm_container_app.gateway[0].ingress[0].fqdn}" : "" }
