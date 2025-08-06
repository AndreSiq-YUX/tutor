import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../../ui/dialog';
import { Button } from '../../../ui/button';
import { Input } from '../../../ui/input';
import { Label } from '../../../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../ui/tabs';
import { AlertTriangle, Eye, EyeOff, Trash2, User, Lock, Settings } from 'lucide-react';
import { updateUser, changeUserPassword, deleteUser, getInstitutions } from '../../../../services/api';

interface Usuario {
  id: string;
  email: string;
  nome_completo: string;
  role: string;
  status: string;
  instituicao_id?: string;
  created_at: string;
  institutions?: {
    id: string;
    nome: string;
  };
}

interface UserEditModalProps {
  usuario: Usuario | null;
  isOpen: boolean;
  onClose: () => void;
  onUserUpdated: () => void;
}

export function UserEditModal({ usuario, isOpen, onClose, onUserUpdated }: UserEditModalProps) {
  console.log('UserEditModal renderizado:', { usuario, isOpen });
  
  const [formData, setFormData] = useState({
    nome_completo: '',
    role: '',
    status: '',
    instituicao_id: ''
  });
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [institutions, setInstitutions] = useState<any[]>([]);

  useEffect(() => {
    if (usuario) {
      setFormData({
        nome_completo: usuario.nome_completo || '',
        role: usuario.role || '',
        status: usuario.status || '',
        instituicao_id: usuario.instituicao_id || ''
      });
    }
  }, [usuario]);

  useEffect(() => {
    loadInstitutions();
  }, []);

  const loadInstitutions = async () => {
    try {
      const data = await getInstitutions();
      setInstitutions(data);
    } catch (error) {
      console.error('Erro ao carregar instituições:', error);
    }
  };

  const handleUpdateUser = async () => {
    if (!usuario) return;

    setLoading(true);
    try {
      await updateUser(usuario.id, {
        nome_completo: formData.nome_completo,
        role: formData.role,
        status: formData.status,
        instituicao_id: formData.instituicao_id || undefined
      });

      alert('Usuário atualizado com sucesso!');
      onUserUpdated();
      onClose();
    } catch (error: any) {
      console.error('Erro ao atualizar usuário:', error);
      alert(error.message || 'Erro ao atualizar usuário');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (!usuario || !newPassword) return;

    if (newPassword !== confirmPassword) {
      alert('As senhas não coincidem!');
      return;
    }

    if (newPassword.length < 6) {
      alert('A senha deve ter pelo menos 6 caracteres!');
      return;
    }

    setLoading(true);
    try {
      await changeUserPassword(usuario.id, newPassword);
      alert('Senha alterada com sucesso!');
      setNewPassword('');
      setConfirmPassword('');
      setShowPassword(false);
    } catch (error: any) {
      console.error('Erro ao alterar senha:', error);
      alert(error.message || 'Erro ao alterar senha');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!usuario || deleteConfirm !== 'DELETAR') return;

    setLoading(true);
    try {
      await deleteUser(usuario.id);
      alert('Usuário deletado com sucesso!');
      onUserUpdated();
      onClose();
    } catch (error: any) {
      console.error('Erro ao deletar usuário:', error);
      alert(error.message || 'Erro ao deletar usuário');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setNewPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setDeleteConfirm('');
    setShowDeleteConfirm(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  if (!usuario) {
    console.log('UserEditModal: Usuário não encontrado, não renderizando modal');
    return null;
  }

  console.log('UserEditModal: Renderizando modal para usuário:', usuario.nome_completo);

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            Editar Usuário: {usuario.nome_completo}
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="info" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="info" className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Informações
            </TabsTrigger>
            <TabsTrigger value="password" className="flex items-center gap-2">
              <Lock className="w-4 h-4" />
              Senha
            </TabsTrigger>
            <TabsTrigger value="delete" className="flex items-center gap-2 text-red-600">
              <Trash2 className="w-4 h-4" />
              Excluir
            </TabsTrigger>
          </TabsList>

          <TabsContent value="info" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="nome_completo">Nome Completo</Label>
                <Input
                  id="nome_completo"
                  value={formData.nome_completo}
                  onChange={(e) => setFormData(prev => ({ ...prev, nome_completo: e.target.value }))}
                  placeholder="Nome completo do usuário"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email (somente leitura)</Label>
                <Input
                  id="email"
                  value={usuario.email}
                  disabled
                  className="bg-gray-50 dark:bg-gray-800"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Perfil</Label>
                <Select value={formData.role} onValueChange={(value) => setFormData(prev => ({ ...prev, role: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o perfil" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="aluno">Aluno</SelectItem>
                    <SelectItem value="professor">Professor</SelectItem>
                    <SelectItem value="admin">Administrador</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select value={formData.status} onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ativo">Ativo</SelectItem>
                    <SelectItem value="inativo">Inativo</SelectItem>
                    <SelectItem value="suspenso">Suspenso</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-2 space-y-2">
                <Label htmlFor="instituicao">Instituição</Label>
                <Select value={formData.instituicao_id} onValueChange={(value) => setFormData(prev => ({ ...prev, instituicao_id: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a instituição" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Nenhuma instituição</SelectItem>
                    {institutions.map((inst) => (
                      <SelectItem key={inst.id} value={inst.id}>
                        {inst.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <h4 className="font-medium mb-2">Informações do Sistema</h4>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-muted-foreground">ID:</span> {usuario.id}
                </div>
                <div>
                  <span className="text-muted-foreground">Criado em:</span> {new Date(usuario.created_at).toLocaleDateString('pt-BR')}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={handleClose}>
                Cancelar
              </Button>
              <Button onClick={handleUpdateUser} disabled={loading}>
                {loading ? 'Salvando...' : 'Salvar Alterações'}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="password" className="space-y-4">
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
              <h4 className="font-medium text-blue-800 dark:text-blue-200 mb-2">Alterar Senha</h4>
              <p className="text-sm text-blue-600 dark:text-blue-300">
                Como administrador, você pode definir uma nova senha para este usuário sem precisar da senha atual.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="newPassword">Nova Senha</Label>
                <div className="relative">
                  <Input
                    id="newPassword"
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Digite a nova senha (mín. 6 caracteres)"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-2 top-1/2 transform -translate-y-1/2"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirmar Nova Senha</Label>
                <Input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirme a nova senha"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => {
                setNewPassword('');
                setConfirmPassword('');
                setShowPassword(false);
              }}>
                Limpar
              </Button>
              <Button 
                onClick={handleChangePassword} 
                disabled={loading || !newPassword || newPassword !== confirmPassword}
              >
                {loading ? 'Alterando...' : 'Alterar Senha'}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="delete" className="space-y-4">
            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg border border-red-200 dark:border-red-800">
              <div className="flex items-center gap-2 text-red-800 dark:text-red-200 mb-2">
                <AlertTriangle className="w-5 h-5" />
                <h4 className="font-medium">Zona de Perigo</h4>
              </div>
              <p className="text-sm text-red-600 dark:text-red-300 mb-4">
                Esta ação irá deletar permanentemente o usuário e todos os seus dados. 
                Esta ação não pode ser desfeita.
              </p>

              {!showDeleteConfirm ? (
                <Button 
                  variant="destructive" 
                  onClick={() => setShowDeleteConfirm(true)}
                  className="w-full"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Deletar Usuário Permanentemente
                </Button>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>
                      Para confirmar, digite <strong>DELETAR</strong> no campo abaixo:
                    </Label>
                    <Input
                      value={deleteConfirm}
                      onChange={(e) => setDeleteConfirm(e.target.value)}
                      placeholder="Digite DELETAR para confirmar"
                      className="font-mono"
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        setShowDeleteConfirm(false);
                        setDeleteConfirm('');
                      }}
                      className="flex-1"
                    >
                      Cancelar
                    </Button>
                    <Button 
                      variant="destructive" 
                      onClick={handleDeleteUser}
                      disabled={loading || deleteConfirm !== 'DELETAR'}
                      className="flex-1"
                    >
                      {loading ? 'Deletando...' : 'Confirmar Exclusão'}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
} 
