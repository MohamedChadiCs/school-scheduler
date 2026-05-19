import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';

export default function Layout() {
  return (
    <div className="flex min-h-screen bg-transparent overflow-x-hidden">
      <Sidebar />
      <main className="flex-1 ml-[240px] min-h-screen overflow-x-hidden min-w-0">
        <div className="animate-fade-in min-w-0">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
