import { AppProvider, useApp } from './contexts/AppContext';
import { AppSidebar } from './components/AppSidebar';
import { Router } from './components/Router';
import { Button } from './components/ui/button';
import { Toaster } from './components/ui/sonner';
import { Menu, BookOpen } from 'lucide-react';

function MobileHeader() {
  const { toggleSidebar, sidebarCollapsed } = useApp();
  
  if (!sidebarCollapsed) return null;
  
  return (
    <header className="lg:hidden bg-background border-b border-border px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
          <BookOpen className="w-4 h-4 text-white" />
        </div>
        <h1 className="font-semibold">ENEM IA</h1>
      </div>
      <Button
        variant="ghost"
        size="icon"
        onClick={toggleSidebar}
        className="h-8 w-8"
      >
        <Menu className="w-4 h-4" />
      </Button>
    </header>
  );
}

function AppContent() {
  const { user, sidebarCollapsed, currentRoute } = useApp();
  
  // Verificar se é a página de chat para aplicar layout especial
  const isChatPage = currentRoute.includes('chat-ia');

  // Se não há usuário logado, mostrar apenas o roteador (páginas públicas)
  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Router />
        <Toaster />
      </div>
    );
  }

  // Se há usuário logado, mostrar layout com sidebar
  return (
    <div className="h-screen flex bg-background">
      {/* Sidebar */}
      <div className={`${sidebarCollapsed ? 'lg:flex hidden' : 'flex'} relative z-30`}>
        <AppSidebar />
      </div>
      
      {/* Overlay para mobile quando sidebar está aberta */}
      {!sidebarCollapsed && (
        <div 
          className="lg:hidden fixed inset-0 bg-black/20 backdrop-blur-sm z-20"
          onClick={() => {}}
        />
      )}
      
      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <MobileHeader />
        <main className="flex-1 overflow-y-auto">
          <div className={isChatPage ? "h-full p-3" : "container mx-auto p-6 max-w-7xl animate-fade-in"}>
            <Router />
          </div>
        </main>
      </div>
      
      <Toaster />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
} 