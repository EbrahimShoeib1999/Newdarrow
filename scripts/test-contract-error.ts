async function test() {
  const loginRes = await fetch('http://localhost:3005/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'alpha-admin@darrow.local', password: 'Password123!' })
  });
  const loginJson = await loginRes.json() as any;
  const token = loginJson.data?.accessToken;

  const contractPayload = {
    title: 'عقد توريد وخدمات — شركة الأمل',
    status: 'draft',
    form: { title: 'عقد توريد وخدمات', client: { name: 'شركة الأمل' }, contractNumber: 'CNT-999', provider: { name: 'Alpha Dynamics' } },
    approvalStatus: 'pending',
    approvedAt: null,
    approvedBy: null,
    createdBy: 'user-123',
    convertedToTasks: false,
    createdTaskIds: []
  };

  const res = await fetch('http://localhost:3005/api/v1/crm/contracts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
    body: JSON.stringify(contractPayload)
  });

  console.log('Contract POST Status:', res.status);
  const postJson = await res.json() as any;
  console.log('Contract Response Body:', JSON.stringify(postJson, null, 2));

  const contractId = postJson.data?.id;
  if (contractId) {
    const putRes = await fetch(`http://localhost:3005/api/v1/crm/contracts/${contractId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body: JSON.stringify({
        status: 'draft',
        form: { ...contractPayload.form, client: { name: 'شركة الأمل الدولية' } },
        approvalStatus: 'pending',
        approvedAt: null,
        approvedBy: null,
        createdBy: 'user-123',
        convertedToTasks: true,
        createdTaskIds: ['task-1', 'task-2']
      })
    });
    console.log('Contract PUT Status:', putRes.status);
    console.log('Contract PUT Body:', JSON.stringify(await putRes.json(), null, 2));
  }
}

test().catch(console.error);
