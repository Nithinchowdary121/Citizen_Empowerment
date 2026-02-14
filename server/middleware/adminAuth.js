export default function adminOnly(req, res, next){
  console.log('adminOnly middleware triggered');
  console.log('Headers:', req.headers);
  // Simple admin check: look for header 'x-role: admin'
  // This is intentionally lightweight; integrate with your real auth later.
  const role = (req.headers['x-role'] || req.header('x-role') || '').toString();
  console.log('Role from header:', role);
  if(role === 'admin') {
    console.log('Admin role confirmed, proceeding.');
    return next();
  }
  console.log('Admin role not found, blocking request.');
  return res.status(403).json({ error: 'Admin role required' });
}
