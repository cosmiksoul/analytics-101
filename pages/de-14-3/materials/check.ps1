# Выполнять в отдельной папке с учебным main.tf. Не применяет план.
$ErrorActionPreference = 'Stop'
terraform fmt -check -diff main.tf
if ($LASTEXITCODE -ne 0) { throw 'Format failed' }
terraform init -backend=false -input=false
if ($LASTEXITCODE -ne 0) { throw 'Init failed' }
terraform validate
if ($LASTEXITCODE -ne 0) { throw 'Validation failed' }
terraform plan -input=false -no-color -detailed-exitcode
$result = $LASTEXITCODE
if ($result -eq 0) { Write-Output 'No changes' }
elseif ($result -eq 2) { Write-Output 'Changes need review' }
else { throw 'Plan failed' }
exit 0
