import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  X,
  Cloud,
  Users,
  ShieldCheck,
  UserCheck,
  UserX,
  LogOut,
  CheckCircle2,
  Clock,
  FileDown,
  Lock,
  Trash2
} from 'lucide-react';
import {
  CloudAccessRequest,
  CloudMember,
  StaffRole
} from '../../utils/firestoreSync';
import { SubstationRecord } from '../../types/portal';

interface StaffSyncModalProps {
  sub: SubstationRecord;
  user: User | null;
  cloudRole: StaffRole | null;
  canDownloadPdf: boolean;
  cloudSynced: boolean;
  members: CloudMember[];
  requests: CloudAccessRequest[];
  ownRequest: CloudAccessRequest | null;
  onClose: () => void;
  onGoogleLogin: () => void;
  onLogout: () => void;
  onRequestAccess: (role: 'operator' | 'viewer') => void;
  onApproveRequest: (req: CloudAccessRequest, role: StaffRole) => void;
  onRejectRequest: (reqUid: string) => void;
  onDeleteRequest: (reqUid: string) => void;
  onUpdateMember: (uid: string, role: StaffRole, active: boolean, canDownloadPdf: boolean) => void;
  onRevokeMember: (uid: string) => void;
}

export const StaffSyncModal: React.FC<StaffSyncModalProps> = ({
  sub,
  user,
  cloudRole,
  canDownloadPdf,
  cloudSynced,
  members,
  requests,
  ownRequest,
  onClose,
  onGoogleLogin,
  onLogout,
  onRequestAccess,
  onApproveRequest,
  onRejectRequest,
  onDeleteRequest,
  onUpdateMember,
  onRevokeMember
}) => {
  const [reqRole, setReqRole] = useState<'operator' | 'viewer'>('operator');
  const pendingRequests = requests.filter((r) => r.status === 'pending');
  const memberUidSet = new Set(members.map((m) => m.uid));
  const rejectedRequests = requests.filter(
    (r) => r.status === 'rejected' && !memberUidSet.has(r.uid)
  );

  const roleMarathi = (r: StaffRole | null) => {
    if (r === 'admin') return 'ॲडमिन (पूर्ण अधिकार)';
    if (r === 'operator') return 'ऑपरेटर (दैनिक नोंदी व स्विच)';
    if (r === 'viewer') return 'सदस्य (फक्त पाहण्यासाठी)';
    return 'परवानगी प्रलंबित';
  };

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-2xl w-full p-5 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Cloud className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                ऑनलाइन क्लाउड सिंक व स्टाफ व्यवस्थापन
              </h3>
              <p className="text-[11px] text-slate-500">
                {sub.name} ({sub.code}) — सर्व स्टाफसाठी रिअल-टाइम Firestore सिंक
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Auth Status Box */}
        {!user ? (
          <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl p-4 space-y-3">
            <div className="text-xs font-bold text-blue-900 dark:text-blue-200 leading-relaxed">
              सर्व ऑपरेटर्स आणि अभियंत्यांसाठी एकाच वेळी लाईव्ह डेटा सिंक सुरू करण्यासाठी तुमच्या Google खात्याने लॉगिन करा.
              लॉगिन केल्यानंतर एका मोबाईलवर केलेली नोंद सर्व स्टाफच्या मोबाईलवर तात्काळ दिसेल.
            </div>
            <button
              type="button"
              onClick={onGoogleLogin}
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm"
            >
              <Cloud className="w-4 h-4" />
              <span>Google ने लॉगिन करा (Live Sync सुरू करा)</span>
            </button>
          </div>
        ) : (
          <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                <CheckCircle2
                  className={`w-4 h-4 ${
                    cloudSynced ? 'text-emerald-600' : 'text-amber-500'
                  }`}
                />
                <span>{user.displayName || user.email}</span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                भूमिका: <strong className="text-blue-700 dark:text-blue-300">{roleMarathi(cloudRole)}</strong> •{' '}
                {cloudSynced ? 'ऑनलाइन लाईव्ह सिंक सक्रिय' : 'सिंक प्रतीक्षेत'}
              </div>
              <div className="text-[11px] font-bold flex items-center gap-1 pt-0.5">
                {canDownloadPdf ? (
                  <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                    <FileDown className="w-3.5 h-3.5" /> PDF डाउनलोड परवानगी: मंजूर
                  </span>
                ) : (
                  <span className="text-amber-700 dark:text-amber-400 inline-flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5" /> PDF डाउनलोड परवानगी: बंद (ॲडमिनच्या परवानगीशिवाय PDF डाउनलोड करता येत नाही)
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1 bg-rose-100 hover:bg-rose-200 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 text-xs font-bold px-3 py-1.5 rounded-lg"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>लॉगआउट</span>
            </button>
          </div>
        )}

        {/* For Signed-In User Without Membership Yet */}
        {user && !cloudRole && (
          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-4 space-y-3 text-xs">
            <div className="font-extrabold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              <span>स्टाफ प्रवेश परवानगी आवश्यक आहे</span>
            </div>
            {ownRequest?.status === 'pending' ? (
              <p className="text-amber-800 dark:text-amber-300">
                तुमची प्रवेश विनंती (<strong>{ownRequest.requestedRole === 'operator' ? 'ऑपरेटर' : 'सदस्य'}</strong>) ॲडमिनकडे पाठवली गेली आहे. ॲडमिनने मंजुरी देताच लाईव्ह सिंक आपोआप सुरू होईल.
              </p>
            ) : ownRequest?.status === 'rejected' ? (
              <p className="text-rose-700 dark:text-rose-300 font-bold">
                तुमची मागील विनंती नाकारली गेली आहे. कृपया उपकेंद्र ॲडमिनशी संपर्क साधा.
              </p>
            ) : (
              <div className="space-y-2.5">
                <p className="text-amber-800 dark:text-amber-300">
                  या उपकेंद्राच्या लाईव्ह डेटाशी जोडण्यासाठी खाली भूमिका निवडा आणि ॲडमिनकडे विनंती पाठवा:
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={reqRole}
                    onChange={(e) => setReqRole(e.target.value as 'operator' | 'viewer')}
                    className="border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 rounded-lg px-3 py-1.5 text-xs font-bold"
                  >
                    <option value="operator">ऑपरेटर (दैनिक नोंदी व स्विच)</option>
                    <option value="viewer">सदस्य (फक्त पाहण्यासाठी)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => onRequestAccess(reqRole)}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-1.5 rounded-lg"
                  >
                    प्रवेश विनंती पाठवा
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Admin Staff Roster & Pending Approvals */}
        {user && cloudRole === 'admin' && (
          <div className="space-y-4">
            {/* Pending Requests */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                <span>प्रलंबित स्टाफ विनंत्या ({pendingRequests.length})</span>
              </div>
              {pendingRequests.length === 0 ? (
                <div className="text-xs text-slate-500 bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3">
                  सध्या कोणतीही प्रलंबित विनंती नाही. इतर स्टाफ सदस्यांनी या पोर्टलवर Google लॉगिन करून विनंती पाठवताच ती येथे दिसेल.
                </div>
              ) : (
                <div className="space-y-2">
                  {pendingRequests.map((r) => (
                    <div
                      key={r.uid}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">{r.displayName}</div>
                        <div className="text-[11px] text-slate-500">
                          मागितलेली भूमिका: {r.requestedRole === 'operator' ? 'ऑपरेटर' : 'सदस्य'}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => onApproveRequest(r, 'operator')}
                          className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2.5 py-1 rounded-lg"
                        >
                          <UserCheck className="w-3.5 h-3.5" /> ऑपरेटर मंजूर
                        </button>
                        <button
                          type="button"
                          onClick={() => onApproveRequest(r, 'viewer')}
                          className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-2.5 py-1 rounded-lg"
                        >
                          सदस्य मंजूर
                        </button>
                        <button
                          type="button"
                          onClick={() => onRejectRequest(r.uid)}
                          className="inline-flex items-center gap-1 bg-rose-600 hover:bg-rose-700 text-white font-bold px-2.5 py-1 rounded-lg"
                        >
                          <UserX className="w-3.5 h-3.5" /> नाकारा
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Active Staff Roster */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-blue-600" />
                <span>मंजूर स्टाफ यादी ({members.length})</span>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
                {members.map((m) => (
                  <div
                    key={m.uid}
                    className="p-3 flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900"
                  >
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">
                        {m.displayName} {m.uid === user.uid ? '(तुम्ही)' : ''}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        स्थिती: {m.active ? 'सक्रिय (Live Sync)' : 'बंद'} • PDF डाउनलोड:{' '}
                        <strong
                          className={
                            m.role === 'admin' || m.canDownloadPdf
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }
                        >
                          {m.role === 'admin'
                            ? 'पूर्ण अधिकार'
                            : m.canDownloadPdf
                            ? 'मंजूर'
                            : 'बंद'}
                        </strong>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {m.role !== 'admin' && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateMember(m.uid, m.role, m.active, !m.canDownloadPdf)
                          }
                          title="या सदस्याला PDF डाउनलोड करण्याची परवानगी द्या किंवा बंद करा"
                          className={`inline-flex items-center gap-1 font-bold px-2.5 py-1 rounded-lg border transition-colors ${
                            m.canDownloadPdf
                              ? 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                              : 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                          }`}
                        >
                          {m.canDownloadPdf ? (
                            <>
                              <FileDown className="w-3.5 h-3.5" /> PDF: मंजूर
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5" /> PDF: बंद
                            </>
                          )}
                        </button>
                      )}
                      <select
                        value={m.role}
                        disabled={m.uid === user.uid}
                        onChange={(e) => {
                          const nextRole = e.target.value as StaffRole;
                          onUpdateMember(
                            m.uid,
                            nextRole,
                            m.active,
                            nextRole === 'admin' ? true : Boolean(m.canDownloadPdf)
                          );
                        }}
                        className="border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-lg px-2 py-1 text-xs font-bold disabled:opacity-60"
                      >
                        <option value="admin">ॲडमिन</option>
                        <option value="operator">ऑपरेटर</option>
                        <option value="viewer">सदस्य (Read-Only)</option>
                      </select>
                      {m.uid !== user.uid && (
                        <button
                          type="button"
                          onClick={() => onRevokeMember(m.uid)}
                          className="bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-bold px-2.5 py-1 rounded-lg"
                        >
                          काढा
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {/* Rejected Requests (Admin Re-Approval Panel) */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <UserX className="w-4 h-4 text-rose-600" />
                <span>नाकारलेल्या विनंत्या — पुन्हा मंजूर करण्याची सोय ({rejectedRequests.length})</span>
              </div>
              {rejectedRequests.length === 0 ? (
                <div className="text-xs text-slate-500 bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3">
                  सध्या कोणतीही नाकारलेली विनंती नाही. एखादी विनंती नाकारल्यास ती येथे दिसेल व तुम्ही तिला कधीही पुन्हा मंजूर करू शकता.
                </div>
              ) : (
                <div className="space-y-2">
                  {rejectedRequests.map((r) => (
                    <div
                      key={r.uid}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">
                          {r.displayName}
                        </div>
                        <div className="text-[11px] text-rose-700 dark:text-rose-300">
                          नाकारलेली विनंती • मागितलेली भूमिका:{' '}
                          {r.requestedRole === 'operator' ? 'ऑपरेटर' : 'सदस्य'}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => onApproveRequest(r, 'operator')}
                          className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2.5 py-1 rounded-lg"
                        >
                          <UserCheck className="w-3.5 h-3.5" /> ऑपरेटर मंजूर
                        </button>
                        <button
                          type="button"
                          onClick={() => onApproveRequest(r, 'viewer')}
                          className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-2.5 py-1 rounded-lg"
                        >
                          सदस्य मंजूर
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRequest(r.uid)}
                          title="ही नाकारलेली विनंती कायमची काढून टाका"
                          className="inline-flex items-center gap-1 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold px-2.5 py-1 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> काढा
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
