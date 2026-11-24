async function test() {
  const loginRes = await fetch('http://localhost:3005/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'alpha-admin@darrow.local', password: 'Password123!' })
  });
  const loginJson = await loginRes.json() as any;
  const token = loginJson.data?.accessToken;

  // Test Customer
  const contactRes = await fetch('http://localhost:3005/api/v1/crm/customers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
    body: JSON.stringify({
      entityType: 'individual',
      firstName: 'DARR-REAL-2026-11-18-Client',
      lastName: 'Al-Tamimi',
      phone: '+966551234567',
      email: 'hussam@tamimi.test',
      notes: 'Important client',
      relationships: ['active_client'],
      classification: 'vip_client'
    })
  });
  console.log('Customer POST Status:', contactRes.status);
  const custBody = await contactRes.json();
  console.log('Customer POST Response:', custBody);

  // Test Lead
  const leadRes = await fetch('http://localhost:3005/api/v1/crm/leads', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
    body: JSON.stringify({
      name: 'DARR-REAL-2026-11-18-Lead-Test',
      company: 'Tamimi Logistics',
      email: 'lead@tamimi.test',
      phone: '+966551234568',
      status: 'new',
      source: 'website',
      sourceOther: '',
      priority: 'high',
      assignedTo: null,
      serviceCategory: 'Logistics',
      notes: 'Test lead notes',
      ownerId: null,
      tags: ['test', 'vip']
    })
  });
  console.log('Lead POST Status:', leadRes.status);
  const leadBody = await leadRes.json();
  console.log('Lead POST Response:', leadBody);
}

test().catch(console.error);
