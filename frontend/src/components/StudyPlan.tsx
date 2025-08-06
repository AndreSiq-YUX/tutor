// Componente: StudyPlan (Evoluído)
// Parte do Sprint 3: Frontend Evoluído
// Requisitos: 7.1, 7.2, 7.3

import React, { useState, useEffect } from 'react';
import { Calendar, Clock, CheckCircle, Star, Bot, User, Plus, Filter, Search } from 'lucide-react';
import { supabase } from '../services/api';

interface Activity {
  id: string;
  title: string;
  description: string;
  activity_type: string;
  competencia_foco?: string;
  completed: boolean;
  added_by_tutor: boolean;
  created_at: string;
  due_date?: string;
  priority: 'low' | 'medium' | 'high';
  estimated_time?: number; // em minutos
  is_new?: boolean; // Para destacar atividades recém-adicionadas
}

interface StudyPlanProps {
  userId: string;
}

const StudyPlan: React.FC<StudyPlanProps> = ({ userId }) => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed' | 'tutor'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [newActivities, setNewActivities] = useState<Set<string>>(new Set());

  // Carregar atividades
  const loadActivities = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('plan_activities')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Marcar atividades novas (criadas nas últimas 24h)
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      
      const activitiesWithNewFlag = data.map(activity => ({
        ...activity,
        is_new: new Date(activity.created_at) > oneDayAgo && activity.added_by_tutor
      }));

      setActivities(activitiesWithNewFlag);

      // Destacar atividades novas por 5 segundos
      const newActivityIds = activitiesWithNewFlag
        .filter(a => a.is_new)
        .map(a => a.id);
      
      if (newActivityIds.length > 0) {
        setNewActivities(new Set(newActivityIds));
        setTimeout(() => {
          setNewActivities(new Set());
        }, 5000);
      }

    } catch (error) {
      console.error('Erro ao carregar atividades:', error);
    } finally {
      setLoading(false);
    }
  };

  // Marcar atividade como concluída
  const toggleActivity = async (activityId: string, completed: boolean) => {
    try {
      const { error } = await supabase
        .from('plan_activities')
        .update({ 
          completed: !completed,
          completed_at: !completed ? new Date().toISOString() : null
        })
        .eq('id', activityId);

      if (error) throw error;

      setActivities(prev => prev.map(activity => 
        activity.id === activityId 
          ? { ...activity, completed: !completed }
          : activity
      ));

    } catch (error) {
      console.error('Erro ao atualizar atividade:', error);
    }
  };

  // Filtrar atividades
  const filteredActivities = activities.filter(activity => {
    // Filtro por status
    if (filter === 'pending' && activity.completed) return false;
    if (filter === 'completed' && !activity.completed) return false;
    if (filter === 'tutor' && !activity.added_by_tutor) return false;

    // Filtro por busca
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      return (
        activity.title.toLowerCase().includes(searchLower) ||
        activity.description.toLowerCase().includes(searchLower) ||
        activity.competencia_foco?.toLowerCase().includes(searchLower)
      );
    }

    return true;
  });

  // Configurar realtime para novas atividades
  useEffect(() => {
    loadActivities();

    // Subscription para atualizações em tempo real
    const subscription = supabase
      .channel('plan_activities_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'plan_activities',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          console.log('Atividade atualizada:', payload);
          loadActivities(); // Recarregar atividades
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [userId]);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'low': return 'text-green-600 bg-green-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getCompetenciaColor = (competencia?: string) => {
    switch (competencia) {
      case 'C1': return 'bg-blue-100 text-blue-800';
      case 'C2': return 'bg-green-100 text-green-800';
      case 'C3': return 'bg-purple-100 text-purple-800';
      case 'C4': return 'bg-orange-100 text-orange-800';
      case 'C5': return 'bg-pink-100 text-pink-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatEstimatedTime = (minutes?: number) => {
    if (!minutes) return null;
    if (minutes < 60) return `${minutes}min`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}min` : `${hours}h`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Plano de Estudos
        </h1>
        <p className="text-gray-600">
          Suas atividades personalizadas e sugestões do Tutor Virtual
        </p>
      </div>

      {/* Filtros e Busca */}
      <div className="bg-white p-4 rounded-lg shadow-sm border mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Filtros */}
          <div className="flex gap-2">
            {[
              { key: 'all', label: 'Todas', count: activities.length },
              { key: 'pending', label: 'Pendentes', count: activities.filter(a => !a.completed).length },
              { key: 'completed', label: 'Concluídas', count: activities.filter(a => a.completed).length },
              { key: 'tutor', label: 'Do Tutor', count: activities.filter(a => a.added_by_tutor).length }
            ].map(({ key, label, count }) => (
              <button
                key={key}
                onClick={() => setFilter(key as any)}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                  filter === key
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {label} ({count})
              </button>
            ))}
          </div>

          {/* Busca */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar atividades..."
              className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center gap-3">
            <Calendar className="w-8 h-8 text-blue-600" />
            <div>
              <p className="text-sm text-gray-600">Total</p>
              <p className="text-xl font-semibold">{activities.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center gap-3">
            <Clock className="w-8 h-8 text-yellow-600" />
            <div>
              <p className="text-sm text-gray-600">Pendentes</p>
              <p className="text-xl font-semibold">{activities.filter(a => !a.completed).length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-8 h-8 text-green-600" />
            <div>
              <p className="text-sm text-gray-600">Concluídas</p>
              <p className="text-xl font-semibold">{activities.filter(a => a.completed).length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center gap-3">
            <Bot className="w-8 h-8 text-purple-600" />
            <div>
              <p className="text-sm text-gray-600">Do Tutor</p>
              <p className="text-xl font-semibold">{activities.filter(a => a.added_by_tutor).length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Lista de Atividades */}
      <div className="space-y-4">
        {filteredActivities.length === 0 ? (
          <div className="text-center py-8">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {searchTerm ? 'Nenhuma atividade encontrada' : 'Nenhuma atividade ainda'}
            </h3>
            <p className="text-gray-600">
              {searchTerm 
                ? 'Tente ajustar os filtros ou termo de busca'
                : 'O Tutor Virtual adicionará atividades personalizadas baseadas no seu progresso'
              }
            </p>
          </div>
        ) : (
          filteredActivities.map((activity) => (
            <div
              key={activity.id}
              className={`bg-white rounded-lg shadow-sm border p-4 transition-all duration-300 ${
                newActivities.has(activity.id) 
                  ? 'ring-2 ring-blue-500 bg-blue-50' 
                  : 'hover:shadow-md'
              } ${activity.completed ? 'opacity-75' : ''}`}
            >
              <div className="flex items-start gap-4">
                {/* Checkbox */}
                <button
                  onClick={() => toggleActivity(activity.id, activity.completed)}
                  className={`mt-1 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                    activity.completed
                      ? 'bg-green-600 border-green-600 text-white'
                      : 'border-gray-300 hover:border-green-500'
                  }`}
                >
                  {activity.completed && <CheckCircle className="w-3 h-3" />}
                </button>

                {/* Conteúdo */}
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h3 className={`font-medium ${
                        activity.completed ? 'line-through text-gray-500' : 'text-gray-900'
                      }`}>
                        {activity.title}
                        {activity.is_new && (
                          <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 animate-pulse">
                            Novo!
                          </span>
                        )}
                      </h3>
                      <p className={`text-sm mt-1 ${
                        activity.completed ? 'text-gray-400' : 'text-gray-600'
                      }`}>
                        {activity.description}
                      </p>
                    </div>

                    {/* Origem */}
                    <div className="flex items-center gap-2 ml-4">
                      {activity.added_by_tutor ? (
                        <div className="flex items-center gap-1 text-purple-600">
                          <Bot className="w-4 h-4" />
                          <span className="text-xs font-medium">Tutor</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 text-gray-600">
                          <User className="w-4 h-4" />
                          <span className="text-xs font-medium">Manual</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Tags e Metadados */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {activity.competencia_foco && (
                      <span className={`px-2 py-1 rounded-full font-medium ${getCompetenciaColor(activity.competencia_foco)}`}>
                        {activity.competencia_foco}
                      </span>
                    )}

                    {activity.priority && activity.priority !== 'low' && (
                      <span className={`px-2 py-1 rounded-full font-medium ${getPriorityColor(activity.priority)}`}>
                        {activity.priority === 'high' ? 'Alta' : 'Média'} Prioridade
                      </span>
                    )}

                    {activity.estimated_time && (
                      <span className="flex items-center gap-1 text-gray-600">
                        <Clock className="w-3 h-3" />
                        {formatEstimatedTime(activity.estimated_time)}
                      </span>
                    )}

                    <span className="text-gray-500">
                      {new Date(activity.created_at).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Botão para adicionar atividade manual */}
      <div className="mt-6 text-center">
        <button className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors">
          <Plus className="w-4 h-4" />
          Adicionar Atividade Manual
        </button>
      </div>
    </div>
  );
};

export default StudyPlan;
