const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// ==========================================
// 已自动填入你的 Supabase 信息
// ==========================================
const SUPABASE_URL = 'https://dqrdlignetifipfavzpr.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_qc2IeNQ_OQN3va6WxqeWKw_K-bO0TTa';
const JWT_SECRET = 'mytokenkey123456';

// 初始化Supabase客户端
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// 1. 注册接口
app.post('/api/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    // 检查用户名是否已存在
    const { data: existingUser } = await supabase
      .from('users')
      .select('username')
      .eq('username', username)
      .single();
    
    if (existingUser) {
      return res.json({ success: false, msg: '用户名已存在' });
    }

    // 加密密码
    const hashedPwd = await bcrypt.hash(password, 10);
    // 插入新用户
    const { error } = await supabase
      .from('users')
      .insert([{ username, password: hashedPwd }]);
    
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    res.json({ success: false, msg: err.message });
  }
});

// 2. 登录接口
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    // 查询用户
    const { data: user } = await supabase
      .from('users')
      .select('*')
      .eq('username', username)
      .single();
    
    if (!user) {
      return res.json({ success: false, msg: '用户不存在' });
    }

    // 校验密码
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.json({ success: false, msg: '密码错误' });
    }

    // 生成登录令牌
    const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ success: true, token, username });
  } catch (err) {
    res.json({ success: false, msg: err.message });
  }
});

// 3. 获取账单接口
app.post('/api/getBills', async (req, res) => {
  try {
    const { token } = req.body;
    const decoded = jwt.verify(token, JWT_SECRET);
    const username = decoded.username;

    // 查询当前用户的所有账单，按时间倒序
    const { data: bills } = await supabase
      .from('bills')
      .select('*')
      .eq('username', username)
      .order('created_at', { ascending: false });
    
    res.json({ success: true, bills: bills || [] });
  } catch (err) {
    res.json({ success: false, msg: err.message });
  }
});

// 4. 新增账单接口
app.post('/api/saveBill', async (req, res) => {
  try {
    const { token, bill } = req.body;
    const decoded = jwt.verify(token, JWT_SECRET);
    const username = decoded.username;

    // 插入新账单
    const { error } = await supabase
      .from('bills')
      .insert([{ ...bill, username }]);
    
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    res.json({ success: false, msg: err.message });
  }
});

// 5. 删除账单接口
app.post('/api/deleteBill', async (req, res) => {
  try {
    const { token, id } = req.body;
    const decoded = jwt.verify(token, JWT_SECRET);
    const username = decoded.username;

    // 删除对应账单（仅删除自己的）
    const { error } = await supabase
      .from('bills')
      .delete()
      .eq('id', id)
      .eq('username', username);
    
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    res.json({ success: false, msg: err.message });
  }
});

// 6. 清空账单接口
app.post('/api/clearBills', async (req, res) => {
  try {
    const { token } = req.body;
    const decoded = jwt.verify(token, JWT_SECRET);
    const username = decoded.username;

    // 清空当前用户所有账单
    const { error } = await supabase
      .from('bills')
      .delete()
      .eq('username', username);
    
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    res.json({ success: false, msg: err.message });
  }
});

// 启动服务器
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`✅ 后端服务启动成功！访问地址：http://localhost:${PORT}`);
});