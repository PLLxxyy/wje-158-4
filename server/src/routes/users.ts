import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../database';
import { authMiddleware, roleMiddleware } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);
router.use(roleMiddleware('admin'));

// GET /api/users - 获取用户列表
router.get('/', (req: Request, res: Response) => {
  const db = getDb();
  const { role } = req.query;

  let sql = 'SELECT id, username, role, real_name, created_at FROM users';
  const params: string[] = [];

  if (role && (role === 'inspector' || role === 'repairer')) {
    sql += ' WHERE role = ?';
    params.push(role as string);
  } else {
    sql += ' WHERE role IN (?, ?)';
    params.push('inspector', 'repairer');
  }

  sql += ' ORDER BY created_at DESC';

  const users = db.prepare(sql).all(...params);
  res.json(users);
});

// POST /api/users - 新增用户
router.post('/', (req: Request, res: Response) => {
  const { username, password, role, real_name } = req.body;

  if (!username || !password || !role || !real_name) {
    res.status(400).json({ error: '用户名、密码、角色和真实姓名不能为空' });
    return;
  }

  if (role !== 'inspector' && role !== 'repairer') {
    res.status(400).json({ error: '角色只能是巡检员或维修员' });
    return;
  }

  if (password.length < 6) {
    res.status(400).json({ error: '密码长度不能少于6位' });
    return;
  }

  const db = getDb();

  const existingUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existingUser) {
    res.status(400).json({ error: '用户名已存在' });
    return;
  }

  const id = uuidv4();
  const hash = bcrypt.hashSync(password, 10);

  db.prepare('INSERT INTO users (id, username, password, role, real_name) VALUES (?, ?, ?, ?, ?)').run(
    id, username, hash, role, real_name
  );

  const newUser = db.prepare('SELECT id, username, role, real_name, created_at FROM users WHERE id = ?').get(id);
  res.status(201).json(newUser);
});

// PUT /api/users/:id - 修改用户姓名
router.put('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const { real_name } = req.body;

  if (!real_name) {
    res.status(400).json({ error: '真实姓名不能为空' });
    return;
  }

  const db = getDb();

  const user = db.prepare('SELECT id, role FROM users WHERE id = ?').get(id) as any;
  if (!user) {
    res.status(404).json({ error: '用户不存在' });
    return;
  }

  if (user.role === 'admin') {
    res.status(403).json({ error: '不能修改管理员账号' });
    return;
  }

  db.prepare('UPDATE users SET real_name = ? WHERE id = ?').run(real_name, id);

  const updatedUser = db.prepare('SELECT id, username, role, real_name, created_at FROM users WHERE id = ?').get(id);
  res.json(updatedUser);
});

// POST /api/users/:id/reset-password - 重置密码
router.post('/:id/reset-password', (req: Request, res: Response) => {
  const { id } = req.params;
  const { password } = req.body;

  if (!password) {
    res.status(400).json({ error: '新密码不能为空' });
    return;
  }

  if (password.length < 6) {
    res.status(400).json({ error: '密码长度不能少于6位' });
    return;
  }

  const db = getDb();

  const user = db.prepare('SELECT id, role FROM users WHERE id = ?').get(id) as any;
  if (!user) {
    res.status(404).json({ error: '用户不存在' });
    return;
  }

  if (user.role === 'admin') {
    res.status(403).json({ error: '不能重置管理员密码' });
    return;
  }

  const hash = bcrypt.hashSync(password, 10);
  db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hash, id);

  res.json({ message: '密码重置成功' });
});

export default router;
