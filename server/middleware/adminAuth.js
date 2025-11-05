export default function adminOnly(req, res, next){
  // Simple admin check: look for header 'x-role: admin'
  // This is intentionally lightweight; integrate with your real auth later.
  const role = (req.headers['x-role'] || req.header('x-role') || '').toString();
  if(role === 'admin') return next();
  return res.status(403).json({ error: 'Admin role required' });
}
