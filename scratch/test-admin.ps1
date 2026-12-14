$loginBody = @{ email = 'admin@medicare.local'; password = 'AdminPassword123!' } | ConvertTo-Json
$loginRes = Invoke-RestMethod -Uri 'http://localhost:5000/api/auth/login' -Method Post -Body $loginBody -ContentType 'application/json'
$token = $loginRes.data.token
Write-Host "Logged in as Admin: $($loginRes.data.user.name) ($($loginRes.data.user.email))"

$headers = @{ Authorization = "Bearer $token" }

# Test Departments API
$deptsRes = Invoke-RestMethod -Uri 'http://localhost:5000/api/departments' -Method Get -Headers $headers
Write-Host "Total departments returned: $($deptsRes.data.departments.Count)"
foreach ($d in $deptsRes.data.departments) {
    Write-Host "  - Department: $($d.name) | Head: $($d.headDoctorName) | Doctors: $($d.doctorCount) | Avg Fee: $($d.avgConsultationFee)"
}

# Test Admin Dashboard
$dashRes = Invoke-RestMethod -Uri 'http://localhost:5000/api/admin/dashboard' -Method Get -Headers $headers
Write-Host "`nAdmin Metrics Summary:"
Write-Host "  - Registered Patients: $($dashRes.data.metrics.patients)"
Write-Host "  - Active Doctors: $($dashRes.data.metrics.activeDoctors) / Total: $($dashRes.data.metrics.totalDoctors)"
Write-Host "  - Total Appointments: $($dashRes.data.metrics.appointments.total) (Confirmed: $($dashRes.data.metrics.appointments.confirmed), Completed: $($dashRes.data.metrics.appointments.completed))"
Write-Host "  - Total Revenue: $($dashRes.data.metrics.revenue.totalRevenue)"
Write-Host "  - Online Consultation Revenue: $($dashRes.data.metrics.revenue.onlineConsultationRevenue)"
Write-Host "  - Operations Surgeries: $($dashRes.data.metrics.operations.surgeries), Admitted: $($dashRes.data.metrics.operations.admitted)"

# Test Dedicated Revenue Reports
$revRes = Invoke-RestMethod -Uri 'http://localhost:5000/api/admin/revenue' -Method Get -Headers $headers
Write-Host "`nDedicated Revenue Reports:"
Write-Host "  - Total Revenue: $($revRes.data.totalRevenue)"
Write-Host "  - Pending Revenue: $($revRes.data.pendingRevenue)"
Write-Host "  - Department Reports Count: $($revRes.data.departmentReports.Count)"

Write-Host "`nAll Admin Dashboard endpoints tested successfully!"
