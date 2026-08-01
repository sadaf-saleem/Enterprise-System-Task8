let currentUser = null;
let authToken = localStorage.getItem('token');

document.addEventListener('DOMContentLoaded', () => {
    if (authToken) {
        currentUser = JSON.parse(localStorage.getItem('user'));
        showDashboard();
    }

    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('requestForm').addEventListener('submit', handleCreateRequest);
});

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (res.ok) {
            authToken = data.token;
            currentUser = data.user;
            localStorage.setItem('token', authToken);
            localStorage.setItem('user', JSON.stringify(currentUser));
            showDashboard();
        } else {
            alert(data.error || 'Login failed');
        }
    } catch (err) {
        alert('Server connectivity error');
    }
}

function showDashboard() {
    document.getElementById('loginSection').style.display = 'none';
    document.getElementById('dashboardSection').style.display = 'block';

    document.getElementById('userName').innerText = currentUser.name;
    document.getElementById('userRole').innerText = currentUser.role;

    const auditContainer = document.getElementById('auditLogContainer');
    if (currentUser.role === 'admin') {
        auditContainer.style.display = 'block';
        loadAuditLogs();
    } else {
        auditContainer.style.display = 'none';
    }

    loadRequests();
}

async function loadRequests() {
    try {
        const res = await fetch('/api/requests', {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const result = await res.json();
        const data = result.data || [];

        document.getElementById('statTotal').innerText = data.length;
        document.getElementById('statPending').innerText = data.filter(r => r.status === 'pending').length;
        document.getElementById('statApproved').innerText = data.filter(r => r.status === 'approved').length;

        const tbody = document.getElementById('requestsTableBody');
        tbody.innerHTML = '';

        data.forEach(req => {
            let actions = '-';
            if ((currentUser.role === 'manager' || currentUser.role === 'admin') && req.status === 'pending') {
                actions = `
                    <button onclick="updateStatus(${req.id}, 'approved')" style="background: #10b981; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer;">Approve</button>
                    <button onclick="rejectPrompt(${req.id})" style="background: #f43f5e; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer;">Reject</button>
                `;
            }

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>#${req.id}</td>
                <td><strong>${req.title}</strong><br><small style="color: #94a3b8">${req.description}</small></td>
                <td>${req.category}</td>
                <td>${req.quantity}</td>
                <td>$${Number(req.estimated_cost).toFixed(2)}</td>
                <td><span style="text-transform: capitalize;">${req.urgency}</span></td>
                <td><span class="status-badge status-${req.status}">${req.status}</span></td>
                <td>${req.requester_name || 'Staff'}</td>
                <td>${actions}</td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) {
        console.error('Failed to load requests', err);
    }
}

async function handleCreateRequest(e) {
    e.preventDefault();
    const payload = {
        title: document.getElementById('reqTitle').value,
        category: document.getElementById('reqCategory').value,
        quantity: parseInt(document.getElementById('reqQuantity').value),
        estimated_cost: parseFloat(document.getElementById('reqCost').value),
        urgency: document.getElementById('reqUrgency').value,
        description: document.getElementById('reqDesc').value
    };

    try {
        const res = await fetch('/api/requests', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            alert('Request created successfully!');
            document.getElementById('requestForm').reset();
            loadRequests();
        } else {
            const err = await res.json();
            alert('Error: ' + err.error);
        }
    } catch (err) {
        alert('Network request error');
    }
}

async function updateStatus(id, status, reason = null) {
    try {
        const res = await fetch(`/api/requests/${id}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ status, rejection_reason: reason })
        });

        if (res.ok) {
            loadRequests();
        } else {
            const err = await res.json();
            alert('Error: ' + err.error);
        }
    } catch (err) {
        alert('Action update error');
    }
}

function rejectPrompt(id) {
    const reason = prompt('Please specify rejection reason:');
    if (reason) {
        updateStatus(id, 'rejected', reason);
    }
}

async function loadAuditLogs() {
    try {
        const res = await fetch('/api/audit', {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const result = await res.json();
        const tbody = document.getElementById('auditTableBody');
        tbody.innerHTML = '';

        (result.data || []).forEach(log => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><small>${new Date(log.timestamp).toLocaleString()}</small></td>
                <td>${log.user_email}</td>
                <td><strong>${log.action}</strong></td>
                <td>${log.resource}</td>
                <td><code>${log.ip_address}</code></td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) {
        console.error('Failed to load audit logs', err);
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    location.reload();
}