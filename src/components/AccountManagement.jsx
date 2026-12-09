import { useState, useEffect, useMemo } from 'react';
import { 
  Users, Plus, Edit3, Trash2, Save, X, Eye, EyeOff, Shield, 
  Mail, Lock, User as UserIcon, CheckCircle, XCircle, AlertCircle, KeyRound, Loader2 
} from 'lucide-react';
import {
  getAdminUsers,
  createAdminUser,
  updateAdminUser,
  deleteAdminUser,
  toggleUserStatus,
  sendAdminPasswordReset,
  updateOwnAdminPassword,
  ROLES,
  PERMISSIONS,
  DEFAULT_ROLE_PERMISSIONS
} from '../services/userManagementService';
import { getAdminRoles, saveAdminRoles } from '../services/contentService';
import { takeSupabaseResults } from '../services/supabaseSync';
import { useAuth } from '../contexts/AuthContext';
import { useAdminConfirm } from './AdminConfirmModal';

const permissionLabels = {
  [PERMISSIONS.DASHBOARD]: 'Dashboard Overview',
  [PERMISSIONS.COMPANY_INFO]: 'Company Information',
  [PERMISSIONS.HERO_SECTION]: 'Hero Section',
  [PERMISSIONS.QUICK_ACTIONS]: 'Quick Actions',
  [PERMISSIONS.ABOUT_SECTION]: 'About Section',
  [PERMISSIONS.ABOUT_PAGE]: 'About Page',
  [PERMISSIONS.WHY_CHOOSE]: 'Why Choose Us',
  [PERMISSIONS.HOW_IT_WORKS]: 'How It Works',
  [PERMISSIONS.CTA_BANNER]: 'CTA Banner',
  [PERMISSIONS.LOAN_PRODUCTS]: 'Loan Products',
  [PERMISSIONS.POLICIES]: 'Policies',
  [PERMISSIONS.TESTIMONIALS]: 'Testimonials',
  [PERMISSIONS.LOAN_APPLICATIONS]: 'Loan Applications',
  [PERMISSIONS.CONTACTS]: 'Contact Submissions',
  [PERMISSIONS.COMPLAINTS]: 'Complaints',
  [PERMISSIONS.FAQ]: 'FAQ Management',
  [PERMISSIONS.CAREERS]: 'Career Applications',
  [PERMISSIONS.NAVBAR]: 'Navigation Bar',
  [PERMISSIONS.BRANCHES]: 'Branches',
  [PERMISSIONS.FOOTER]: 'Footer',
  [PERMISSIONS.IMAGES]: 'Images',
  [PERMISSIONS.EMAIL_NOTIFICATIONS]: 'Email Notifications',
  [PERMISSIONS.ACCOUNT_MANAGEMENT]: 'Account Management'
};

const fallbackRoleLabels = {
  [ROLES.SUPER_ADMIN]: 'Super Admin',
  [ROLES.HR]: 'HR Manager',
  [ROLES.CONTENT_MANAGER]: 'Content Manager',
  [ROLES.LOAN_OFFICER]: 'Loan Officer'
};

const slugifyRoleId = (name = '') =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || `role_${Date.now()}`;

export default function AccountManagement() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState(getAdminRoles);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showRolesModal, setShowRolesModal] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [roleForm, setRoleForm] = useState({ name: '', permissions: [] });
  const [editingUser, setEditingUser] = useState(null);
  const [viewPermissions, setViewPermissions] = useState(null);
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [newOwnPassword, setNewOwnPassword] = useState('');
  const [submittingUser, setSubmittingUser] = useState(false);
  const [savingRole, setSavingRole] = useState(false);
  const [modalError, setModalError] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const { currentUser } = useAuth();
  const { confirm, confirmModal } = useAdminConfirm();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: ROLES.HR,
    permissions: []
  });

  useEffect(() => {
    loadUsers();
    const refresh = () => {
      loadUsers();
      setRoles(getAdminRoles());
    };
    // Supabase realtime/poll updates fire this event; keep the table & roles current.
    window.addEventListener('contentUpdated', refresh);
    return () => window.removeEventListener('contentUpdated', refresh);
  }, []);

  const roleMap = useMemo(
    () => new Map(roles.map((r) => [r.id, r])),
    [roles]
  );

  const getRoleName = (roleId) =>
    roleMap.get(roleId)?.name || fallbackRoleLabels[roleId] || roleId;

  const loadUsers = () => {
    const allUsers = getAdminUsers();
    setUsers(allUsers);
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const handleRoleChange = (roleId) => {
    const matched = roleMap.get(roleId);
    setFormData({
      ...formData,
      role: roleId,
      permissions: matched ? [...(matched.permissions || [])] : (DEFAULT_ROLE_PERMISSIONS[roleId] || [])
    });
  };

  const resetRoleForm = () => {
    setEditingRole(null);
    setRoleForm({ name: '', permissions: [] });
  };

  const toggleRolePermission = (permission) => {
    setRoleForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(permission)
        ? prev.permissions.filter((p) => p !== permission)
        : [...prev.permissions, permission],
    }));
  };

  const handleSaveRole = async () => {
    const trimmedName = roleForm.name.trim();
    if (!trimmedName) {
      showMessage('error', 'Please enter a role name.');
      return;
    }

    let nextRoles;
    if (editingRole) {
      nextRoles = roles.map((r) =>
        r.id === editingRole.id
          ? { ...r, name: trimmedName, permissions: roleForm.permissions }
          : r
      );
    } else {
      let id = slugifyRoleId(trimmedName);
      if (roleMap.has(id)) {
        id = `${id}_${Date.now().toString().slice(-4)}`;
      }
      nextRoles = [
        ...roles,
        {
          id,
          name: trimmedName,
          permissions: roleForm.permissions,
          isSystem: false,
        },
      ];
    }

    const confirmed = await confirm({
      title: editingRole ? 'Save Role Changes?' : 'Create New Role?',
      message: editingRole
        ? `Save changes to the "${trimmedName}" role?`
        : `Create the new "${trimmedName}" role with ${roleForm.permissions.length} permission(s)?`,
      confirmLabel: editingRole ? 'Save Role' : 'Create Role',
      tone: 'primary',
    });
    if (!confirmed) return;

    setSavingRole(true);
    try {
      saveAdminRoles(nextRoles);
      await takeSupabaseResults().catch(() => []);
      setRoles(nextRoles);
      showMessage('success', editingRole ? 'Role updated successfully.' : `Role "${trimmedName}" created.`);
      resetRoleForm();
    } finally {
      setSavingRole(false);
    }
  };

  const handleDeleteRole = async (role) => {
    if (role.isSystem) return;
    const assignedCount = users.filter((u) => u.role === role.id).length;
    const confirmMsg = assignedCount
      ? `Delete role "${role.name}"? ${assignedCount} staff profile(s) currently use this role.`
      : `Delete role "${role.name}"?`;
    const confirmed = await confirm({
      title: 'Delete Role?',
      message: confirmMsg,
      confirmLabel: 'Delete Role',
      tone: 'danger',
    });
    if (!confirmed) return;

    const nextRoles = roles.filter((r) => r.id !== role.id);
    saveAdminRoles(nextRoles);
    await takeSupabaseResults().catch(() => []);
    setRoles(nextRoles);
    if (editingRole?.id === role.id) resetRoleForm();
    showMessage('success', `Role "${role.name}" deleted.`);
  };

  const handlePermissionToggle = (permission) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permission)
        ? prev.permissions.filter(p => p !== permission)
        : [...prev.permissions, permission]
    }));
  };

  const handleCreate = async () => {
    setModalError('');
    if (!formData.name || !formData.email) {
      setModalError('Please fill in the name and email.');
      return;
    }
    if (!formData.password || formData.password.length < 6) {
      setModalError('Please enter a password (minimum 6 characters).');
      return;
    }

    const confirmed = await confirm({
      title: 'Create Staff Profile?',
      message: `Create staff account and login for ${formData.name} (${formData.email})?`,
      confirmLabel: 'Create Account',
      tone: 'primary',
    });
    if (!confirmed) return;

    setSubmittingUser(true);
    try {
      const result = await createAdminUser(formData, currentUser.id);

      if (result.success) {
        showMessage(
          'success',
          result.note || 'Staff account and login created successfully.'
        );
        loadUsers();
        setShowCreateModal(false);
        resetForm();
      } else {
        setModalError(result.error || 'Could not create account.');
      }
    } finally {
      setSubmittingUser(false);
    }
  };

  const handleSendPasswordReset = async (user) => {
    const confirmed = await confirm({
      title: 'Send Password Reset Email?',
      message: `Send a password reset link to ${user.email}?`,
      confirmLabel: 'Send Reset Link',
      tone: 'primary',
    });
    if (!confirmed) return;

    const res = await sendAdminPasswordReset(user.email);
    if (res.success) {
      showMessage('success', `Password reset email sent to ${user.email}.`);
    } else {
      showMessage('error', res.error || 'Could not send password reset email.');
    }
  };

  const handleUpdateOwnPassword = async () => {
    if (!newOwnPassword || newOwnPassword.length < 6) {
      showMessage('error', 'New password must be at least 6 characters.');
      return;
    }
    const confirmed = await confirm({
      title: 'Update Your Password?',
      message: 'Change your login password to the new password entered?',
      confirmLabel: 'Update Password',
      tone: 'primary',
    });
    if (!confirmed) return;

    const res = await updateOwnAdminPassword(newOwnPassword);
    if (res.success) {
      setNewOwnPassword('');
      showMessage('success', 'Your password has been updated.');
    } else {
      showMessage('error', res.error || 'Could not update password.');
    }
  };

  const handleUpdate = async () => {
    if (!editingUser) return;
    setModalError('');

    const confirmed = await confirm({
      title: 'Save Account Changes?',
      message: `Save updates to ${formData.name} (${formData.email})?`,
      confirmLabel: 'Save Changes',
      tone: 'primary',
    });
    if (!confirmed) return;

    const updates = {
      name: formData.name,
      email: formData.email,
      role: formData.role,
      permissions: formData.permissions
    };

    setSubmittingUser(true);
    try {
      const result = await updateAdminUser(editingUser.id, updates);
      
      if (result.success) {
        showMessage('success', 'User updated successfully');
        loadUsers();
        setEditingUser(null);
        resetForm();
      } else {
        setModalError(result.error || 'Could not update account.');
      }
    } finally {
      setSubmittingUser(false);
    }
  };

  const handleDelete = async (userId) => {
    const confirmed = await confirm({
      title: 'Delete Staff Account?',
      message: 'Are you sure you want to delete this user? This action cannot be undone.',
      confirmLabel: 'Delete User',
      tone: 'danger',
    });
    if (!confirmed) return;

    const result = await deleteAdminUser(userId);
    
    if (result.success) {
      showMessage('success', 'User deleted successfully');
      loadUsers();
    } else {
      showMessage('error', result.error);
    }
  };

  const handleToggleStatus = async (userId) => {
    const result = await toggleUserStatus(userId);
    
    if (result.success) {
      showMessage('success', 'User status updated');
      loadUsers();
    } else {
      showMessage('error', result.error);
    }
  };

  const openEditModal = (user) => {
    setEditingUser(user);
    setNewOwnPassword('');
    setFormData({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      permissions: user.permissions || []
    });
  };

  const resetForm = () => {
    const defaultRole = roles.find((r) => r.id === ROLES.HR) || roles[0];
    setShowCreatePassword(false);
    setNewOwnPassword('');
    setModalError('');
    setFormData({
      name: '',
      email: '',
      password: '',
      role: defaultRole?.id || ROLES.HR,
      permissions: defaultRole?.permissions ? [...defaultRole.permissions] : (DEFAULT_ROLE_PERMISSIONS[ROLES.HR] || [])
    });
  };

  const closeModals = () => {
    setShowCreateModal(false);
    setEditingUser(null);
    setViewPermissions(null);
    resetForm();
  };

  return (
    <div className="space-y-6">
      {confirmModal}
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Account Management</h2>
          <p className="text-gray-600 mt-1">Staff roles and permissions. Logins are managed by Supabase Auth.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              resetRoleForm();
              setShowRolesModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 border border-[#e63847] text-[#e63847] bg-white rounded-lg hover:bg-[#fff5f6] transition-colors text-sm font-medium"
          >
            <Shield className="w-4 h-4" />
            Manage Roles
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowCreateModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-[#e63847] text-white rounded-lg hover:bg-[#c4303c] transition-colors text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Add Staff Profile
          </button>
        </div>
      </div>

      {/* Message Alert */}
      {message.text && (
        <div className={`p-4 rounded-lg flex items-center gap-3 ${
          message.type === 'success' 
            ? 'bg-green-50 border border-green-200 text-green-800' 
            : 'bg-red-50 border border-red-200 text-red-800'
        }`}>
          {message.type === 'success' 
            ? <CheckCircle className="w-5 h-5" /> 
            : <AlertCircle className="w-5 h-5" />
          }
          <p className="text-sm font-medium">{message.text}</p>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
        <table className="w-full min-w-[640px]">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left py-2.5 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Name</th>
              <th className="text-left py-2.5 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Email</th>
              <th className="text-left py-2.5 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Role</th>
              <th className="text-left py-2.5 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Status</th>
              <th className="text-left py-2.5 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Created</th>
              <th className="text-right py-2.5 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 shrink-0 bg-red-100 rounded-full flex items-center justify-center">
                      <UserIcon className="w-3.5 h-3.5 text-[#e63847]" />
                    </div>
                    <span className="text-sm font-medium text-gray-900">{user.name}</span>
                  </div>
                </td>
                <td className="py-2.5 px-3 text-xs text-gray-600 max-w-[180px] truncate" title={user.email}>{user.email}</td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                    <Shield className="w-3 h-3 shrink-0" />
                    {getRoleName(user.role)}
                  </span>
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <button
                    onClick={() => handleToggleStatus(user.id)}
                    disabled={user.id === currentUser.id}
                    className="disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {user.isActive ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs font-medium">
                        <CheckCircle className="w-3 h-3 shrink-0" />
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs font-medium">
                        <XCircle className="w-3 h-3 shrink-0" />
                        Inactive
                      </span>
                    )}
                  </button>
                </td>
                <td className="py-2.5 px-3 text-xs text-gray-600 whitespace-nowrap">
                  {new Date(user.createdAt).toLocaleDateString()}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => setViewPermissions(user)}
                      className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                      title="View Permissions"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => openEditModal(user)}
                      className="p-1.5 text-[#e63847] hover:bg-[#fff5f6] rounded transition-colors"
                      title="Edit User"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSendPasswordReset(user)}
                      className="p-1.5 text-amber-600 hover:bg-amber-50 rounded transition-colors"
                      title="Send Password Reset Email"
                    >
                      <KeyRound className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(user.id)}
                      disabled={user.id === currentUser.id}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Delete User"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {users.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No users found</p>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {(showCreateModal || editingUser) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-900">
                {editingUser ? 'Edit User Account' : 'Create New Account'}
              </h3>
              <button onClick={closeModals} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {modalError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2 text-sm text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              {/* Basic Info */}
              <div className="space-y-4">
                <h4 className="font-medium text-gray-900">Basic Information</h4>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#e63847] focus:border-transparent"
                    placeholder="John Doe"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#e63847] focus:border-transparent"
                    placeholder="john.doe@ramaiahcapital.com"
                  />
                </div>

                {!editingUser ? (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Password <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showCreatePassword ? 'text' : 'password'}
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#e63847] focus:border-transparent"
                        placeholder="Minimum 6 characters"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCreatePassword((v) => !v)}
                        className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600"
                        title={showCreatePassword ? 'Hide password' : 'Show password'}
                      >
                        {showCreatePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                      Creates the staff login in Supabase Auth with this email and password.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-gray-900">Password Reset</p>
                        <p className="text-xs text-gray-500">
                          Send a password reset link to {editingUser.email}.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSendPasswordReset(editingUser)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#e63847] text-[#e63847] bg-white rounded-lg text-xs font-medium hover:bg-[#fff5f6] transition-colors"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        Send Reset Email
                      </button>
                    </div>
                    {editingUser.id === currentUser?.id && (
                      <div className="pt-2 border-t border-gray-200">
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Or Set Your New Password Directly
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="password"
                            value={newOwnPassword}
                            onChange={(e) => setNewOwnPassword(e.target.value)}
                            placeholder="New password (min 6 chars)"
                            className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#e63847] focus:border-transparent bg-white"
                          />
                          <button
                            type="button"
                            onClick={handleUpdateOwnPassword}
                            className="px-3 py-1.5 bg-gray-900 text-white rounded-lg text-xs font-medium hover:bg-gray-800"
                          >
                            Update Password
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-gray-700">
                      Role <span className="text-red-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        resetRoleForm();
                        setShowRolesModal(true);
                      }}
                      className="text-xs text-[#e63847] hover:text-[#c4303c] font-medium"
                    >
                      + Create / Manage Roles
                    </button>
                  </div>
                  <select
                    value={formData.role}
                    onChange={(e) => handleRoleChange(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#e63847] focus:border-transparent"
                  >
                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>{role.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Permissions */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="font-medium text-gray-900">Access Permissions</h4>
                  <button
                    onClick={() => setFormData({ ...formData, permissions: Object.values(PERMISSIONS) })}
                    className="text-xs text-[#e63847] hover:text-[#c4303c]"
                  >
                    Select All
                  </button>
                </div>
                
                <div className="grid grid-cols-2 gap-3 max-h-60 overflow-y-auto border border-gray-200 rounded-lg p-4">
                  {Object.entries(permissionLabels).map(([permission, label]) => (
                    <label
                      key={permission}
                      className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded"
                    >
                      <input
                        type="checkbox"
                        checked={formData.permissions.includes(permission)}
                        onChange={() => handlePermissionToggle(permission)}
                        className="w-4 h-4 text-[#e63847] border-gray-300 rounded focus:ring-[#e63847]"
                      />
                      <span className="text-sm text-gray-700">{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  disabled={submittingUser}
                  onClick={closeModals}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submittingUser}
                  onClick={editingUser ? handleUpdate : handleCreate}
                  className="flex items-center gap-2 px-4 py-2 bg-[#e63847] text-white rounded-lg hover:bg-[#c4303c] disabled:opacity-60 transition-colors"
                >
                  {submittingUser ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  {submittingUser
                    ? (editingUser ? 'Updating...' : 'Creating...')
                    : (editingUser ? 'Update Account' : 'Create Account')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Permissions Modal */}
      {viewPermissions && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-lg w-full max-h-[80vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-900">
                Permissions: {viewPermissions.name}
              </h3>
              <button onClick={() => setViewPermissions(null)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <div className="space-y-2">
                {viewPermissions.permissions.map((permission) => (
                  <div key={permission} className="flex items-center gap-2 p-2 bg-green-50 rounded">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-gray-700">{permissionLabels[permission] || permission}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manage / Create Roles Modal */}
      {showRolesModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Create &amp; Manage Roles</h3>
                <p className="text-xs text-gray-500">Custom roles created here appear in the Role dropdown when creating or editing staff accounts.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowRolesModal(false);
                  resetRoleForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Create / Edit Role Form */}
              <div className="rounded-lg border border-gray-200 bg-gray-50/60 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-sm text-gray-900">
                    {editingRole ? `Edit Role: ${editingRole.name}` : 'Create New Role'}
                  </h4>
                  {editingRole && (
                    <button
                      type="button"
                      onClick={resetRoleForm}
                      className="text-xs text-gray-600 hover:text-gray-900"
                    >
                      + Switch to Create New
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Role Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={roleForm.name}
                    onChange={(e) => setRoleForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. Branch Manager, Support Executive"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#e63847] focus:border-transparent bg-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-gray-700">Default Role Permissions</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setRoleForm((prev) => ({ ...prev, permissions: Object.values(PERMISSIONS) }))}
                        className="text-xs text-[#e63847] hover:text-[#c4303c] font-medium"
                      >
                        Select All
                      </button>
                      <button
                        type="button"
                        onClick={() => setRoleForm((prev) => ({ ...prev, permissions: [] }))}
                        className="text-xs text-gray-500 hover:text-gray-700"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto border border-gray-200 rounded-lg p-3 bg-white">
                    {Object.entries(permissionLabels).map(([permission, label]) => (
                      <label
                        key={permission}
                        className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1.5 rounded"
                      >
                        <input
                          type="checkbox"
                          checked={roleForm.permissions.includes(permission)}
                          onChange={() => toggleRolePermission(permission)}
                          className="w-4 h-4 text-[#e63847] border-gray-300 rounded focus:ring-[#e63847]"
                        />
                        <span className="text-xs text-gray-700">{label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  {editingRole && (
                    <button
                      type="button"
                      onClick={resetRoleForm}
                      className="px-3 py-1.5 border border-gray-300 text-gray-700 rounded-lg text-sm hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveRole}
                    disabled={savingRole}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#e63847] text-white rounded-lg text-sm font-medium hover:bg-[#c4303c] disabled:opacity-60 transition-colors"
                  >
                    {savingRole ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    {savingRole
                      ? editingRole ? 'Saving...' : 'Creating...'
                      : editingRole ? 'Update Role' : 'Create Role'}
                  </button>
                </div>
              </div>

              {/* Existing Roles List */}
              <div className="space-y-2">
                <h4 className="font-semibold text-sm text-gray-900">Existing Roles ({roles.length})</h4>
                <div className="divide-y divide-gray-200 border border-gray-200 rounded-lg overflow-hidden">
                  {roles.map((role) => (
                    <div key={role.id} className="flex items-center justify-between px-4 py-3 bg-white">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm text-gray-900">{role.name}</span>
                          {role.isSystem && (
                            <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-[11px] font-medium">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {(role.permissions || []).length} permission(s)
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingRole(role);
                            setRoleForm({
                              name: role.name,
                              permissions: [...(role.permissions || [])],
                            });
                          }}
                          className="p-1.5 text-[#e63847] hover:bg-[#fff5f6] rounded transition-colors"
                          title="Edit Role"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {!role.isSystem && (
                          <button
                            type="button"
                            onClick={() => handleDeleteRole(role)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                            title="Delete Role"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
