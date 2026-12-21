import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Search,
  Download,
  Upload,
  Trash2,
  Building2,
  Users,
  UserCheck,
  CheckCircle2,
  Save,
} from 'lucide-react';
import api from '../lib/api';
import { Modal, StatusBadge } from '../components/ui/Common';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';

export default function EmployeesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'HR';
  const hasProfile = Boolean(user?.employee_profile_id);

  const [tab, setTab] = useState<'directory' | 'departments' | 'my-profile'>('directory');
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);

  const [empForm, setEmpForm] = useState({
    employee_id: '',
    full_name: '',
    email: '',
    phone_number: '',
    department: '',
    designation: '',
    joining_date: new Date().toISOString().slice(0, 10),
    employment_status: 'ACTIVE',
    role: 'EMPLOYEE',
    password: '',
  });

  const [bulkRows, setBulkRows] = useState([
    {
      employee_id: '',
      full_name: '',
      email: '',
      password: '',
      department: '',
      designation: '',
      role: 'EMPLOYEE',
      joining_date: new Date().toISOString().slice(0, 10),
    },
  ]);

  const [deptForm, setDeptForm] = useState({ code: '', name: '', description: '' });

  const [myProfileForm, setMyProfileForm] = useState<Record<string, any>>({
    phone_number: '',
    date_of_birth: '',
    gender: '',
    blood_group: '',
    personal_email: '',
    current_address: '',
    permanent_address: '',
    city: '',
    state: '',
    postal_code: '',
    emergency_contact_name: '',
    emergency_contact_relation: '',
    emergency_contact_phone: '',
    highest_qualification: '',
    skills: '',
    linkedin_url: '',
    bio: '',
    bank_name: '',
    account_number_last4: '',
    pan_or_tax_id: '',
  });

  const { data: employeesData, isLoading } = useQuery({
    queryKey: ['employees', search, deptFilter],
    queryFn: async () =>
      (await api.get('/employees/', { params: { search: search || undefined, department: deptFilter || undefined } })).data,
  });

  const { data: deptsData } = useQuery({
    queryKey: ['departments'],
    queryFn: async () => (await api.get('/departments/')).data,
  });

  const { data: myProfileData } = useQuery({
    queryKey: ['my-employee-profile'],
    queryFn: async () => (await api.get('/employees/my-profile/')).data,
    enabled: hasProfile,
  });

  useEffect(() => {
    if (myProfileData) {
      setMyProfileForm({
        phone_number: myProfileData.phone_number || '',
        date_of_birth: myProfileData.date_of_birth || '',
        gender: myProfileData.gender || '',
        blood_group: myProfileData.blood_group || '',
        personal_email: myProfileData.personal_email || '',
        current_address: myProfileData.current_address || '',
        permanent_address: myProfileData.permanent_address || '',
        city: myProfileData.city || '',
        state: myProfileData.state || '',
        postal_code: myProfileData.postal_code || '',
        emergency_contact_name: myProfileData.emergency_contact_name || '',
        emergency_contact_relation: myProfileData.emergency_contact_relation || '',
        emergency_contact_phone: myProfileData.emergency_contact_phone || '',
        highest_qualification: myProfileData.highest_qualification || '',
        skills: myProfileData.skills || '',
        linkedin_url: myProfileData.linkedin_url || '',
        bio: myProfileData.bio || '',
        bank_name: myProfileData.bank_name || '',
        account_number_last4: myProfileData.account_number_last4 || '',
        pan_or_tax_id: myProfileData.pan_or_tax_id || '',
      });
    }
  }, [myProfileData]);

  const updateMyProfileMut = useMutation({
    mutationFn: (payload: any) => api.patch('/employees/my-profile/', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-employee-profile'] });
      qc.invalidateQueries({ queryKey: ['employees'] });
      showToast('Your profile has been saved');
    },
    onError: () => showToast('Failed to update profile — check fields', 'error'),
  });

  const createEmpMut = useMutation({
    mutationFn: (payload: any) => api.post('/employees/', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      setEmpModalOpen(false);
      setEmpForm({
        employee_id: '',
        full_name: '',
        email: '',
        phone_number: '',
        department: '',
        designation: '',
        joining_date: new Date().toISOString().slice(0, 10),
        employment_status: 'ACTIVE',
        role: 'EMPLOYEE',
        password: '',
      });
      showToast('Employee added');
    },
    onError: () => showToast('Failed to add employee', 'error'),
  });

  const deleteEmpMut = useMutation({
    mutationFn: (id: number) => api.delete(`/employees/${id}/`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      showToast('Employee removed');
    },
  });

  const createDeptMut = useMutation({
    mutationFn: (payload: any) => api.post('/departments/', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['departments'] });
      setDeptModalOpen(false);
      setDeptForm({ code: '', name: '', description: '' });
      showToast('Department created');
    },
    onError: () => showToast('Failed to create department', 'error'),
  });

  const bulkCreateMut = useMutation({
    mutationFn: (payload: any) => api.post('/employees/bulk-create/', payload),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      setBulkModalOpen(false);
      showToast(`Created ${res.data.created} employees`);
    },
    onError: () => showToast('Bulk add failed', 'error'),
  });

  const handleExportExcel = async () => {
    const res = await api.get('/employees/export-excel/', { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'employees.xlsx';
    a.click();
  };

  const downloadCsvTemplate = () => {
    const csvContent =
      'employee_id,full_name,email,password,department,designation,role,joining_date\n' +
      'EMP-101,Riya Sharma,riya@company.com,,Engineering,Software Engineer,EMPLOYEE,2026-12-21\n';
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bulk_employees_template.csv';
    a.click();
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await api.post('/employees/import-csv/', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      const note = res.data.invites_queued > 0
        ? ` (${res.data.invites_queued} invite emails sending)`
        : '';
      showToast(`CSV Imported: ${res.data.created} created, ${res.data.updated} updated${note}`);
      qc.invalidateQueries({ queryKey: ['employees'] });
      qc.invalidateQueries({ queryKey: ['departments'] });
    } catch {
      showToast('CSV import failed', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const employees = employeesData?.results || employeesData || [];
  const departments = deptsData?.results || deptsData || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Employees</h1>
          <p className="text-xs text-slate-500">
            {isAdmin
              ? 'Click any employee name to view their complete profile details'
              : 'View team directory and complete your personal profile'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-purple-200/80 bg-white p-1 text-xs font-medium shadow-2xs">
            <button
              onClick={() => setTab('directory')}
              className={`rounded-lg px-3 py-1.5 transition-colors ${tab === 'directory' ? 'bg-[#EDE9FE] text-[#6D28D9]' : 'text-slate-600 hover:text-slate-900'}`}
            >
              Directory ({employees.length})
            </button>
            <button
              onClick={() => setTab('departments')}
              className={`rounded-lg px-3 py-1.5 transition-colors ${tab === 'departments' ? 'bg-[#EDE9FE] text-[#6D28D9]' : 'text-slate-600 hover:text-slate-900'}`}
            >
              Departments ({departments.length})
            </button>
            {hasProfile && (
              <button
                onClick={() => setTab('my-profile')}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 transition-colors ${tab === 'my-profile' ? 'bg-[#EDE9FE] text-[#6D28D9]' : 'text-slate-600 hover:text-slate-900'}`}
              >
                <UserCheck className="h-3.5 w-3.5" /> My Profile
              </button>
            )}
          </div>

          {isAdmin && tab === 'directory' && (
            <>
              <button
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-purple-50"
              >
                <Download className="h-3.5 w-3.5" /> Export
              </button>
              <button
                onClick={downloadCsvTemplate}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-purple-50"
              >
                <Download className="h-3.5 w-3.5" /> CSV Template
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-purple-200 bg-[#EDE9FE]/70 px-3 py-1.5 text-xs font-semibold text-[#6D28D9] hover:bg-[#EDE9FE]">
                <Upload className="h-3.5 w-3.5" /> Bulk Import (CSV)
                <input type="file" accept=".csv" className="hidden" onChange={handleImportCsv} />
              </label>
              <button
                onClick={() => setEmpModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
              >
                <Plus className="h-3.5 w-3.5" /> Add Employee
              </button>
            </>
          )}

          {isAdmin && tab === 'departments' && (
            <button
              onClick={() => setDeptModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
            >
              <Plus className="h-3.5 w-3.5" /> Add Department
            </button>
          )}
        </div>
      </div>

      {tab === 'directory' && (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-purple-100 bg-white p-3 shadow-2xs">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or designation..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-1.5 pl-9 pr-3 text-xs outline-none focus:border-violet-400 focus:bg-white"
              />
            </div>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 outline-none"
            >
              <option value="">All Departments</option>
              {departments.map((d: any) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-purple-100 bg-[#FAF8FF] font-semibold text-slate-500">
                  <tr>
                    {isAdmin && <th className="px-5 py-3.5">ID</th>}
                    <th className="px-5 py-3.5">Name</th>
                    <th className="px-5 py-3.5">Department</th>
                    <th className="px-5 py-3.5">Role / Designation</th>
                    <th className="px-5 py-3.5">Status</th>
                    {isAdmin && <th className="px-5 py-3.5">Profile</th>}
                    {isAdmin && <th className="px-5 py-3.5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <tr><td colSpan={7} className="px-5 py-8 text-center text-slate-400">Loading employees...</td></tr>
                  ) : employees.length === 0 ? (
                    <tr><td colSpan={7} className="px-5 py-8 text-center text-slate-400">No employees found.</td></tr>
                  ) : (
                    employees.map((emp: any) => (
                      <tr key={emp.id} className="hover:bg-purple-50/30">
                        {isAdmin && <td className="px-5 py-3.5 font-medium text-slate-900">{emp.employee_id}</td>}
                        <td className="px-5 py-3.5">
                          {isAdmin ? (
                            <button
                              type="button"
                              onClick={() => setSelectedEmployee(emp)}
                              className="text-left group"
                            >
                              <div className="font-semibold text-[#6D28D9] group-hover:underline">
                                {emp.full_name}
                              </div>
                              <div className="text-[11px] text-slate-400">{emp.email}</div>
                            </button>
                          ) : (
                            <div className="font-semibold text-slate-900">{emp.full_name}</div>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-slate-600">{emp.department_name || '-'}</td>
                        <td className="px-5 py-3.5">
                          <span className="inline-flex rounded-lg bg-[#EDE9FE]/70 px-2.5 py-0.5 text-[11px] font-medium text-[#6D28D9]">
                            {emp.designation}
                          </span>
                        </td>
                        <td className="px-5 py-3.5"><StatusBadge status={emp.employment_status} /></td>
                        {isAdmin && (
                          <td className="px-5 py-3.5">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${emp.profile_completed ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                              {emp.profile_completed ? 'Complete' : 'Incomplete'}
                            </span>
                          </td>
                        )}
                        {isAdmin && (
                          <td className="px-5 py-3.5 text-right">
                            <button
                              onClick={() => deleteEmpMut.mutate(emp.id)}
                              className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete Employee"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab === 'departments' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {departments.map((d: any) => (
            <div key={d.id} className="rounded-2xl border border-purple-100 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-[#EDE9FE] px-2.5 py-0.5 text-xs font-semibold text-[#6D28D9]">{d.code}</span>
                <Building2 className="h-4 w-4 text-violet-400" />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-slate-900">{d.name}</h3>
              <p className="mt-1 text-xs text-slate-500 line-clamp-2">{d.description || 'No description'}</p>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span>Head: {d.head_name || 'Unassigned'}</span>
                <span className="font-medium text-slate-700">{d.employee_count} members</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'my-profile' && myProfileData && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateMyProfileMut.mutate({
              ...myProfileForm,
              date_of_birth: myProfileForm.date_of_birth || null,
            });
          }}
          className="space-y-5 rounded-2xl border border-purple-100 bg-white p-6 shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-purple-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">{myProfileData.full_name} ({myProfileData.employee_id})</h2>
              <p className="text-xs text-slate-500">{myProfileData.designation} · {myProfileData.department_name || 'General'} · {myProfileData.email}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${myProfileData.profile_completed ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                <CheckCircle2 className="h-3.5 w-3.5" />
                {myProfileData.profile_completed ? 'Profile Completed' : 'Complete Required Fields'}
              </span>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700"
              >
                <Save className="h-3.5 w-3.5" /> Save Profile
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 text-xs">
            {/* Personal Details */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-violet-600">Personal Details</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium text-slate-600">Phone Number *</label>
                  <input value={myProfileForm.phone_number} onChange={(e) => setMyProfileForm({ ...myProfileForm, phone_number: e.target.value })} placeholder="+91 9876543210" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">Date of Birth</label>
                  <input type="date" value={myProfileForm.date_of_birth} onChange={(e) => setMyProfileForm({ ...myProfileForm, date_of_birth: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">Gender</label>
                  <select value={myProfileForm.gender} onChange={(e) => setMyProfileForm({ ...myProfileForm, gender: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2">
                    <option value="">Select</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">Blood Group</label>
                  <input value={myProfileForm.blood_group} onChange={(e) => setMyProfileForm({ ...myProfileForm, blood_group: e.target.value })} placeholder="O+, A+, B+" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">Personal Email</label>
                <input type="email" value={myProfileForm.personal_email} onChange={(e) => setMyProfileForm({ ...myProfileForm, personal_email: e.target.value })} placeholder="personal@gmail.com" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
              </div>
            </div>

            {/* Address */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-violet-600">Address Information</h3>
              <div>
                <label className="mb-1 block font-medium text-slate-600">Current Address *</label>
                <textarea rows={2} value={myProfileForm.current_address} onChange={(e) => setMyProfileForm({ ...myProfileForm, current_address: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">Permanent Address</label>
                <textarea rows={2} value={myProfileForm.permanent_address} onChange={(e) => setMyProfileForm({ ...myProfileForm, permanent_address: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input placeholder="City" value={myProfileForm.city} onChange={(e) => setMyProfileForm({ ...myProfileForm, city: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
                <input placeholder="State" value={myProfileForm.state} onChange={(e) => setMyProfileForm({ ...myProfileForm, state: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
                <input placeholder="Postal Code" value={myProfileForm.postal_code} onChange={(e) => setMyProfileForm({ ...myProfileForm, postal_code: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
              </div>
            </div>

            {/* Emergency Contact */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-violet-600">Emergency Contact</h3>
              <div className="grid grid-cols-3 gap-3">
                <input placeholder="Contact Name *" value={myProfileForm.emergency_contact_name} onChange={(e) => setMyProfileForm({ ...myProfileForm, emergency_contact_name: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
                <input placeholder="Relation" value={myProfileForm.emergency_contact_relation} onChange={(e) => setMyProfileForm({ ...myProfileForm, emergency_contact_relation: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
                <input placeholder="Phone *" value={myProfileForm.emergency_contact_phone} onChange={(e) => setMyProfileForm({ ...myProfileForm, emergency_contact_phone: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
              </div>
              <h3 className="pt-2 text-xs font-bold uppercase tracking-wider text-violet-600">Bank &amp; Tax Info</h3>
              <div className="grid grid-cols-3 gap-3">
                <input placeholder="Bank Name" value={myProfileForm.bank_name} onChange={(e) => setMyProfileForm({ ...myProfileForm, bank_name: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
                <input placeholder="Account Last 4" value={myProfileForm.account_number_last4} onChange={(e) => setMyProfileForm({ ...myProfileForm, account_number_last4: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
                <input placeholder="PAN / Tax ID" value={myProfileForm.pan_or_tax_id} onChange={(e) => setMyProfileForm({ ...myProfileForm, pan_or_tax_id: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
              </div>
            </div>

            {/* Qualifications & Skills */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-violet-600">Qualifications &amp; Skills</h3>
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Highest Qualification" value={myProfileForm.highest_qualification} onChange={(e) => setMyProfileForm({ ...myProfileForm, highest_qualification: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
                <input placeholder="LinkedIn URL" value={myProfileForm.linkedin_url} onChange={(e) => setMyProfileForm({ ...myProfileForm, linkedin_url: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
              </div>
              <input placeholder="Skills (e.g. React, Python, SQL)" value={myProfileForm.skills} onChange={(e) => setMyProfileForm({ ...myProfileForm, skills: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
              <textarea rows={2} placeholder="Short Bio / About" value={myProfileForm.bio} onChange={(e) => setMyProfileForm({ ...myProfileForm, bio: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
            </div>
          </div>
        </form>
      )}

      {/* Admin: Employee Full Details Modal (on clicking employee name) */}
      <Modal
        open={Boolean(selectedEmployee)}
        onClose={() => setSelectedEmployee(null)}
        title={selectedEmployee ? `${selectedEmployee.full_name} (${selectedEmployee.employee_id})` : ''}
      >
        {selectedEmployee && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between rounded-xl bg-[#FAF8FF] p-3 border border-purple-100">
              <div>
                <div className="font-semibold text-slate-900">{selectedEmployee.designation}</div>
                <div className="text-slate-500">{selectedEmployee.department_name || 'No Department'} · Joined {selectedEmployee.joining_date}</div>
              </div>
              <StatusBadge status={selectedEmployee.employment_status} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div><span className="text-slate-400">Work Email:</span><div className="font-medium text-slate-800">{selectedEmployee.email}</div></div>
              <div><span className="text-slate-400">Phone:</span><div className="font-medium text-slate-800">{selectedEmployee.phone_number || '-'}</div></div>
              <div><span className="text-slate-400">Personal Email:</span><div className="font-medium text-slate-800">{selectedEmployee.personal_email || '-'}</div></div>
              <div><span className="text-slate-400">DOB / Gender / Blood:</span><div className="font-medium text-slate-800">{selectedEmployee.date_of_birth || '-'} · {selectedEmployee.gender || '-'} · {selectedEmployee.blood_group || '-'}</div></div>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <div className="font-semibold text-violet-700 mb-1">Address</div>
              <div className="text-slate-700">Current: {selectedEmployee.current_address || '-'}</div>
              <div className="text-slate-500">Permanent: {selectedEmployee.permanent_address || '-'} ({selectedEmployee.city} {selectedEmployee.state} {selectedEmployee.postal_code})</div>
            </div>

            <div className="border-t border-slate-100 pt-3 grid grid-cols-2 gap-3">
              <div>
                <div className="font-semibold text-violet-700 mb-1">Emergency Contact</div>
                <div className="text-slate-800">{selectedEmployee.emergency_contact_name || '-'} ({selectedEmployee.emergency_contact_relation || '-'})</div>
                <div className="text-slate-500">{selectedEmployee.emergency_contact_phone || '-'}</div>
              </div>
              <div>
                <div className="font-semibold text-violet-700 mb-1">Bank &amp; Tax</div>
                <div className="text-slate-800">{selectedEmployee.bank_name || '-'} (****{selectedEmployee.account_number_last4 || '----'})</div>
                <div className="text-slate-500">PAN/Tax: {selectedEmployee.pan_or_tax_id || '-'}</div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <div className="font-semibold text-violet-700 mb-1">Qualifications &amp; Skills</div>
              <div className="text-slate-800">Qualification: {selectedEmployee.highest_qualification || '-'}</div>
              <div className="text-slate-600">Skills: {selectedEmployee.skills || '-'}</div>
              {selectedEmployee.bio && <div className="mt-1 text-slate-500">{selectedEmployee.bio}</div>}
            </div>
          </div>
        )}
      </Modal>

      <Modal open={empModalOpen} onClose={() => setEmpModalOpen(false)} title="Add Employee">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createEmpMut.mutate({ ...empForm, department: empForm.department ? Number(empForm.department) : null });
          }}
          className="space-y-3 text-sm"
        >
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="Employee ID (EMP-1010)" value={empForm.employee_id} onChange={(e) => setEmpForm({ ...empForm, employee_id: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
            <input required placeholder="Full Name" value={empForm.full_name} onChange={(e) => setEmpForm({ ...empForm, full_name: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input required type="email" placeholder="Work Email" value={empForm.email} onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
            <input type="password" minLength={8} placeholder="Password (optional - or employee signs up)" value={empForm.password} onChange={(e) => setEmpForm({ ...empForm, password: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select value={empForm.department} onChange={(e) => setEmpForm({ ...empForm, department: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2">
              <option value="">Select Department</option>
              {departments.map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <input required placeholder="Designation" value={empForm.designation} onChange={(e) => setEmpForm({ ...empForm, designation: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="date" value={empForm.joining_date} onChange={(e) => setEmpForm({ ...empForm, joining_date: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
            <select value={empForm.role} onChange={(e) => setEmpForm({ ...empForm, role: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2">
              <option value="EMPLOYEE">Employee</option>
              <option value="MANAGER">Manager</option>
              <option value="HR">HR</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEmpModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs">Cancel</button>
            <button type="submit" className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-700">Save Employee</button>
          </div>
        </form>
      </Modal>

      <Modal open={deptModalOpen} onClose={() => setDeptModalOpen(false)} title="Create Department">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createDeptMut.mutate(deptForm);
          }}
          className="space-y-3 text-sm"
        >
          <input required placeholder="Code (e.g. FIN)" value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
          <input required placeholder="Department Name" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
          <textarea placeholder="Description" value={deptForm.description} onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" rows={3} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDeptModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs">Cancel</button>
            <button type="submit" className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-medium text-white">Create</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
