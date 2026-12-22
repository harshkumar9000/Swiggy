import React, { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useApp } from '../../store/AppContext';
import { validateSafetyReport } from '../../utils/validation';

const REPORT_REASONS = [
  'Packaging issue',
  'Allergen disclosure question',
  'Temperature / handling concern',
  'Wrong item or portion',
  'Pickup counter issue',
];

export function ReportConcernModal({ open, onClose, listing, restaurantId }) {
  const { createSafetyReport, studentProfile, showToast } = useApp();
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    const check = validateSafetyReport({ reason, description });
    if (!check.isValid) {
      setErrors(check.errors);
      return;
    }

    try {
      createSafetyReport({
        listingId: listing?.id,
        restaurantId: restaurantId || listing?.restaurantId,
        reporterId: studentProfile?.id,
        reporterName: studentProfile?.name,
        reason,
        description,
      });
      showToast({
        title: 'Safety concern logged',
        description: 'Added to the Admin safety review queue.',
        tone: 'warning',
      });
      setDescription('');
      setErrors({});
      onClose?.();
    } catch (err) {
      setErrors({ form: err.message });
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Report a food or pickup concern"
      subtitle={listing ? `For ${listing.title}` : 'Demo safety & quality feedback'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3 rounded-xl bg-lc-orange-soft/70 border border-[#ffd4ae] flex gap-2.5 text-xs text-lc-ink leading-relaxed">
          <ShieldAlert className="w-4 h-4 text-lc-orange-dark shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Do not consume any item if packaging is damaged, temperature feels unsafe, or allergens
            are unclear. Reports appear immediately in the Admin moderation queue.
          </span>
        </div>

        <div>
          <label htmlFor="report-reason" className="block text-sm font-medium text-lc-ink mb-1.5">
            Reason
          </label>
          <select
            id="report-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full h-11 px-3 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm text-lc-ink"
          >
            {REPORT_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          {errors.reason && <p className="text-xs text-lc-danger mt-1">{errors.reason}</p>}
        </div>

        <div>
          <label htmlFor="report-desc" className="block text-sm font-medium text-lc-ink mb-1.5">
            What happened?
          </label>
          <textarea
            id="report-desc"
            rows={4}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (errors.description) setErrors({});
            }}
            placeholder="Describe packaging, temperature, allergen label, or counter pickup issue..."
            className="w-full p-3 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm text-lc-ink"
          />
          {errors.description && <p className="text-xs text-lc-danger mt-1">{errors.description}</p>}
        </div>

        {errors.form && <p className="text-xs text-lc-danger">{errors.form}</p>}

        <div className="flex justify-end gap-2.5 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger">
            Submit concern
          </Button>
        </div>
      </form>
    </Modal>
  );
}
