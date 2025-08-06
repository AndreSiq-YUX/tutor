import { useApp } from '../contexts/AppContext';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { Switch } from './ui/switch';
import { 
  BookOpen, 
  PenTool, 
  Clock, 
  BarChart3, 
  MessageCircle, 
  User, 
  Target,
  Library,
  CreditCard,
  Users,
  Settings,
  Database,
  Activity,
  LogOut,
  Home,
  ChevronLeft,
  ChevronRight,
  Moon,
  Sun,
  DollarSign,
  Zap,
  Brain
} from 'lucide-react';

const menuItems = {
  aluno: [
    { icon: Home, label: 'Dashboard', route: '/aluno/dashboard' },
    { icon: PenTool, label: 'Enviar Redação', route: '/aluno/enviar' },
    { icon: Clock, label: 'Histórico', route: '/aluno/historico' },
    { icon: Target, label: 'Plano de Estudos', route: '/aluno/plano' },
    { icon: MessageCircle, label: 'Chat IA', route: '/aluno/chat' },
    { icon: Library, label: 'Biblioteca', route: '/aluno/biblioteca' },
    { icon: BarChart3, label: 'Estatísticas', route: '/aluno/estatisticas' },
    { icon: User, label: 'Perfil', route: '/aluno/perfil' },
    { icon: CreditCard, label: 'Planos', route: '/aluno/planos' }
  ],
  professor: [
    { icon: Home, label: 'Dashboard', route: '/professor/dashboard' },
    { icon: Users, label: 'Turmas', route: '/professor/turmas' },
    { icon: PenTool, label: 'Correções', route: '/professor/correcoes' },
    { icon: MessageCircle, label: 'Comentários', route: '/professor/comentarios' },
    { icon: BarChart3, label: 'Estatísticas', route: '/professor/estatisticas' },
    { icon: User, label: 'Perfil', route: '/professor/perfil' }
  ],
  admin: [
    { icon: Home, label: 'Dashboard', route: '/admin/dashboard' },
    { icon: Users, label: 'Usuários', route: '/admin/usuarios' },
    { icon: Brain, label: 'Gestão RAG', route: '/admin/gestao-rag' },
    { icon: Settings, label: 'Controle IA', route: '/admin/controle-ia' },
    { icon: DollarSign, label: 'Custos IA', route: '/admin/custos-ia' },
    { icon: Zap, label: 'Otimizações IA', route: '/admin/otimizacoes-ia' },
    { icon: BookOpen, label: 'Editor Prompts', route: '/admin/editor-prompts' },
    { icon: Database, label: 'Logs & Métricas', route: '/admin/logs' },
    { icon: Settings, label: 'Modelos IA', route: '/admin/modelos' },
    { icon: Activity, label: 'Moderação', route: '/admin/moderacao' },
    { icon: CreditCard, label: 'Planos', route: '/admin/planos' },
    { icon: BarChart3, label: 'Planejamento', route: '/admin/planejamento' }
  ],
  public: []
};

const NavItem = ({ item, isActive, collapsed }: { item: any; isActive: boolean; collapsed: boolean }) => {
  const content = (
    <Button
      variant={isActive ? "default" : "ghost"}
      className={`w-full justify-start gap-3 transition-all duration-200 ${
        collapsed ? 'px-2' : 'px-3'
      } ${isActive ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-accent'}`}
      size={collapsed ? "icon" : "default"}
    >
      <item.icon className={`${collapsed ? 'w-5 h-5' : 'w-4 h-4'} flex-shrink-0`} />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Button>
  );

  if (collapsed) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            {content}
          </TooltipTrigger>
          <TooltipContent side="right" className="ml-2">
            {item.label}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return content;
};

export function AppSidebar() {
  const { user, currentRoute, navigateTo, logout, theme, toggleTheme, sidebarCollapsed, toggleSidebar } = useApp();

  if (!user) return null;

  const items = menuItems[user.profile] || [];

  return (
    <div className={`bg-sidebar border-r border-sidebar-border flex flex-col transition-all duration-300 ${
      sidebarCollapsed ? 'w-16' : 'w-64'
    }`}>
      {/* Header */}
      <div className={`p-4 border-b border-sidebar-border ${sidebarCollapsed ? 'px-2' : ''}`}>
        <div className="flex items-center justify-between">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <BookOpen className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-sidebar-foreground">ENEM IA</h3>
                <p className="text-xs text-sidebar-foreground/60">Correção Inteligente</p>
              </div>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            className="text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent h-8 w-8"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-4 space-y-1">
        <div className={`space-y-1 ${sidebarCollapsed ? 'px-2' : 'px-3'}`}>
          {items.map((item) => (
            <div key={item.route} onClick={() => navigateTo(item.route)}>
              <NavItem 
                item={item}
                isActive={currentRoute === item.route}
                collapsed={sidebarCollapsed}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Theme Toggle */}
      {!sidebarCollapsed && (
        <div className="px-3 py-2 border-t border-sidebar-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-sidebar-foreground/80">
              <Sun className="w-4 h-4" />
              <span>Tema</span>
              <Moon className="w-4 h-4" />
            </div>
            <Switch
              checked={theme === 'dark'}
              onCheckedChange={toggleTheme}
              className="data-[state=checked]:bg-sidebar-primary"
            />
          </div>
        </div>
      )}

      {/* User Profile */}
      <div className={`p-4 border-t border-sidebar-border ${sidebarCollapsed ? 'px-2' : ''}`}>
        {sidebarCollapsed ? (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex justify-center">
                  <Avatar className="w-8 h-8">
                    <AvatarFallback className="bg-sidebar-accent text-sidebar-accent-foreground text-xs">
                      {user.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                </div>
              </TooltipTrigger>
              <TooltipContent side="right" className="ml-2">
                <div>
                  <p className="font-medium">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.profile}</p>
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Avatar className="w-10 h-10">
                <AvatarFallback className="bg-sidebar-accent text-sidebar-accent-foreground">
                  {user.name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sidebar-foreground truncate">{user.name}</p>
                <div className="flex items-center gap-2">
                  <p className="text-xs text-sidebar-foreground/60 capitalize">{user.profile}</p>
                  {user.plan && (
                    <Badge variant="secondary" className="text-xs px-1.5 py-0 bg-sidebar-accent/50">
                      {user.plan}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={logout}
              className="w-full justify-start gap-2 border-sidebar-border bg-sidebar hover:bg-sidebar-accent text-sidebar-foreground"
            >
              <LogOut className="w-3 h-3" />
              Logout
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
