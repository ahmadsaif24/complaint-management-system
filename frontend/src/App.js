// src/App.js
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer'; // ← added
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import Categories from './pages/Categories';
import Home from './pages/Home';
import Complaints from './pages/Complaints';

import api from './axiosConfig';
import { useAuth } from './context/AuthContext';
import { demoAdapter, demoUser, resetDemo } from './demo';
import { Navigate } from 'react-router-dom';

const demo = process.env.REACT_APP_DEMO === 'true';
if (demo) {
  api.defaults.adapter = demoAdapter;
  const current = JSON.parse(sessionStorage.getItem('user') || 'null');
  const role = ['customer','admin','staff'].includes(current?.role) ? current.role : 'customer';
  sessionStorage.setItem('user', JSON.stringify(demoUser(role)));
}

function DemoBar() {
  const {user,login} = useAuth();
  const switchTo = role => {
    login(demoUser(role));
    window.location.assign(role === 'admin' ? '/complaints?all=1' : '/complaints');
  };
  return <aside style={{display:'flex',flexWrap:'wrap',alignItems:'center',justifyContent:'center',gap:10,padding:'14px 12px',background:'#112e42',color:'white',fontSize:14}}>
    <strong>Interactive demo</strong>
    <span>Sample data only · Changes stay in this tab</span>
    {['customer','admin','staff'].map(role=><button key={role} aria-pressed={user?.role===role}
      style={{padding:'6px 13px',borderRadius:6,background:user?.role===role?'#b4f3df':'#315169',color:user?.role===role?'#112e42':'white',textTransform:'capitalize'}}
      onClick={()=>switchTo(role)}>{role}</button>)}
    <button style={{textDecoration:'underline'}} onClick={()=>{resetDemo();switchTo('customer')}}>Reset demo</button>
  </aside>;
}

function App() {
  return (
    <Router>
      <Navbar />

      {/* Spacer: push content below fixed navbar */}
      <div className="h-20" />

      {demo && <DemoBar />}
      <Routes>
        <Route path="/login" element={demo ? <Navigate replace to="/" /> : <Login />} />
        <Route path="/register" element={demo ? <Navigate replace to="/" /> : <Register />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/categories" element={<Categories />} />
        <Route path="/" element={<Home />} />
        <Route path="/complaints" element={<Complaints />} />
      </Routes>

      <Footer /> {/* ← renders on every page */}
    </Router>
  );
}

export default App;

