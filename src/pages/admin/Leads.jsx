import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import {
  CalendarCheck,
  MessageSquare,
  Phone,
  Mail,
  ExternalLink,
  Check,
  X,
  Clock,
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';
import AdminPageHeader from '../../components/admin/AdminPageHeader';

function getLeadBadge(status) {
  switch (status) {
    case 'confirmed':
    case 'contacted':
      return 'bg-teal-500/15 text-teal-300 border-teal-400/30';
    case 'completed':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30';
    case 'cancelled':
      return 'bg-red-500/15 text-red-300 border-red-400/30';
    default:
      return 'bg-amber-500/15 text-amber-300 border-amber-400/30';
  }
}

export default function Leads() {
  const { addToast } = useApp();
  const [activeTab, setActiveTab] = useState('visits');
  const [visits, setVisits] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const [visitsData, inquiriesData] = await Promise.all([
          apiRequest('/admin/visits'),
          apiRequest('/admin/inquiries'),
        ]);
        if (!active) return;
        setVisits(Array.isArray(visitsData?.items) ? visitsData.items : []);
        setInquiries(Array.isArray(inquiriesData?.items) ? inquiriesData.items : []);
      } catch (err) {
        if (active) addToast(err.message || 'Failed to load inquiries & visits', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [addToast]);

  const handleVisitStatus = async (id, status) => {
    try {
      const res = await apiRequest(`/admin/visits/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setVisits((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: res?.visit?.status || status } : item))
      );
      addToast(`Visit updated to ${status}`);
    } catch (err) {
      addToast(err.message || 'Failed to update visit status', 'error');
    }
  };

  const handleInquiryStatus = async (id, status) => {
    try {
      const res = await apiRequest(`/admin/inquiries/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setInquiries((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: res?.inquiry?.status || status } : item
        )
      );
      addToast(`Inquiry marked ${status}`);
    } catch (err) {
      addToast(err.message || 'Failed to update inquiry status', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        indexCode="/05"
        eyebrow="Buyer Engagement & Field Ops"
        title="Inquiries &"
        accent="Scheduled Visits"
      >
        <button
          type="button"
          onClick={() => setActiveTab('visits')}
          className={`px-4 py-2 rounded-full text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === 'visits'
              ? 'bg-[#F4F5F3] text-[#0B0E0D] font-semibold shadow-sm'
              : 'glass-panel text-[#A1ABA5] hover:text-white'
          }`}
        >
          <CalendarCheck className="w-3.5 h-3.5" />
          <span>Physical Visits ({visits.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('inquiries')}
          className={`px-4 py-2 rounded-full text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === 'inquiries'
              ? 'bg-[#F4F5F3] text-[#0B0E0D] font-semibold shadow-sm'
              : 'glass-panel text-[#A1ABA5] hover:text-white'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Owner Inquiries ({inquiries.length})</span>
        </button>
      </AdminPageHeader>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-28 glass-panel rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : activeTab === 'visits' ? (
        visits.length === 0 ? (
          <div className="glass-panel rounded-3xl p-12 text-center">
            <CalendarCheck className="w-8 h-8 text-[#7A857F] mx-auto mb-3" />
            <p className="text-sm font-medium text-[#F4F5F3]">No scheduled physical visits yet</p>
            <p className="text-xs text-[#7A857F] mt-1">
              Walkthrough bookings created on any property detail page will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {visits.map((visit) => (
              <div
                key={visit.id}
                className="glass-panel rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/property/${visit.propertyId}`}
                      className="text-base font-medium text-[#F4F5F3] hover:text-emerald-300 inline-flex items-center gap-1.5"
                    >
                      <span>{visit.propertyTitle || `Property #${visit.propertyId}`}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#7A857F]" />
                    </Link>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${getLeadBadge(
                        visit.status
                      )}`}
                    >
                      {visit.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#A1ABA5]">
                    Visitor: <span className="text-white font-medium">{visit.name}</span> ·{' '}
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3 h-3 text-emerald-400" />
                      {visit.phone}
                    </span>{' '}
                    · <Clock className="w-3 h-3 inline text-amber-300" />{' '}
                    <strong className="text-white">{visit.preferredDate}</strong> at {visit.timeSlot}
                  </p>
                  {visit.notes && (
                    <p className="text-xs text-[#7A857F] bg-[#0B0E0D] border border-white/10 rounded-xl px-3 py-2 mt-2">
                      Note: {visit.notes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleVisitStatus(visit.id, 'confirmed')}
                    className="px-3.5 py-2 rounded-full bg-teal-500/15 text-teal-300 border border-teal-400/30 hover:bg-teal-500/25 text-xs font-medium cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVisitStatus(visit.id, 'completed')}
                    className="px-3.5 py-2 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 hover:bg-emerald-500/25 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3 h-3" />
                    Completed
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVisitStatus(visit.id, 'cancelled')}
                    className="px-3.5 py-2 rounded-full bg-red-500/15 text-red-300 border border-red-400/30 hover:bg-red-500/25 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                    Cancel
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : inquiries.length === 0 ? (
        <div className="bg-[#121715] border border-white/10 rounded-2xl p-12 text-center">
          <MessageSquare className="w-8 h-8 text-[#7A857F] mx-auto mb-3" />
          <p className="text-sm font-medium text-[#F4F5F3]">No buyer inquiries yet</p>
          <p className="text-xs text-[#7A857F] mt-1">
            Messages sent through the &ldquo;Contact Owner&rdquo; modal will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {inquiries.map((inq) => (
            <div
              key={inq.id}
              className="bg-[#121715] border border-white/10 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/property/${inq.propertyId}`}
                    className="text-base font-medium text-[#F4F5F3] hover:text-emerald-300 inline-flex items-center gap-1.5"
                  >
                    <span>{inq.propertyTitle || `Property #${inq.propertyId}`}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#7A857F]" />
                  </Link>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${getLeadBadge(
                      inq.status
                    )}`}
                  >
                    {inq.status}
                  </span>
                </div>
                <p className="text-xs text-[#A1ABA5]">
                  From: <span className="text-white font-medium">{inq.name}</span> ·{' '}
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3 h-3 text-emerald-400" />
                    {inq.phone}
                  </span>
                  {inq.email && (
                    <span className="ml-2 inline-flex items-center gap-1">
                      <Mail className="w-3 h-3 text-[#7A857F]" />
                      {inq.email}
                    </span>
                  )}
                  {inq.createdAt && !Number.isNaN(Date.parse(inq.createdAt)) && (
                    <span className="ml-2 text-[#7A857F]">
                      · {format(new Date(inq.createdAt), 'MMM d, HH:mm')}
                    </span>
                  )}
                </p>
                <p className="text-sm text-[#F4F5F3] bg-[#0B0E0D] border border-white/10 rounded-xl px-3.5 py-2.5 mt-2">
                  {inq.message}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleInquiryStatus(inq.id, 'contacted')}
                  className="px-3.5 py-2 rounded-full bg-teal-500/15 text-teal-300 border border-teal-400/30 hover:bg-teal-500/25 text-xs font-medium cursor-pointer"
                >
                  Mark Contacted
                </button>
                <button
                  type="button"
                  onClick={() => handleInquiryStatus(inq.id, 'completed')}
                  className="px-3.5 py-2 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 hover:bg-emerald-500/25 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3 h-3" />
                  Resolved
                </button>
                <button
                  type="button"
                  onClick={() => handleInquiryStatus(inq.id, 'cancelled')}
                  className="px-3.5 py-2 rounded-full bg-red-500/15 text-red-300 border border-red-400/30 hover:bg-red-500/25 text-xs font-medium cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
