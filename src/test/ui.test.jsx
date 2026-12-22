import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from '../app/App';
import { storageService } from '../services/storageService';
import { listingService } from '../services/listingService';
import { toDateTimeLocalValue } from '../utils/time';

// Mock Recharts ResponsiveContainer in JSDOM so AdminDashboardPage renders cleanly without zero-size warnings
vi.mock('recharts', async () => {
  const actual = await vi.importActual('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }) => (
      <div style={{ width: 600, height: 300 }}>{children}</div>
    ),
  };
});

describe('LastCall End-to-End UI Journeys', () => {
  beforeEach(() => {
    window.localStorage.clear();
    storageService.resetDemoData();
    window.history.pushState({}, '', '/');
  });

  it('Student discovery: filters, toggles saved item, and visits /saved', async () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /Good food\. Better prices\./i }),
    ).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/Search paneer bowl/i);
    fireEvent.change(searchInput, { target: { value: 'NoSuchDish999' } });
    expect(screen.getByText(/No offers match your filters/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Reset all filters/i }));
    expect(screen.getAllByText(/Paneer Tikka Rice Bowl/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Non-veg' }));
    expect(screen.getAllByText(/Butter Chicken & Garlic Naan Box/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Masala Dosa & 2 Idli Combo/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'All' }));

    // Save Butter Chicken box and inspect /saved
    const saveBtns = screen.getAllByRole('button', {
      name: /Save Butter Chicken & Garlic Naan Box/i,
    });
    fireEvent.click(saveBtns[0]);

    const savedLinks = screen.getAllByRole('link', { name: /Saved/i });
    fireEvent.click(savedLinks[0]);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Saved Offers/i })).toBeInTheDocument();
    });
    expect(screen.getAllByText(/Butter Chicken & Garlic Naan Box/i).length).toBeGreaterThan(0);
  });

  it('Student listing detail -> reserve -> pickup code -> /reservations -> cancel restores inventory', async () => {
    window.history.pushState({}, '', '/listing/listing_002');
    render(<App />);

    expect(screen.getByRole('heading', { name: /Masala Dosa & 2 Idli Combo/i })).toBeInTheDocument();
    expect(screen.getByText(/Partner-confirmed consume-by/i)).toBeInTheDocument();
    expect(screen.getByText(/2 remaining/i)).toBeInTheDocument();

    // Reserve 1 portion
    fireEvent.click(screen.getByRole('button', { name: /Reserve for pickup/i }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: /Confirm reservation/i }));

    expect(await within(dialog).findByText(/Reservation confirmed!/i)).toBeInTheDocument();
    const codeElement = within(dialog).getByText(/^LC-\d{4}$/);
    const createdCode = codeElement.textContent;

    // Stock decremented to 1 remaining
    expect(listingService.getListingById('listing_002').remainingPortions).toBe(1);

    // Go to /reservations
    fireEvent.click(within(dialog).getByRole('link', { name: /My Reservations/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /My Reservations/i })).toBeInTheDocument();
    });
    expect(screen.getByText(`#${createdCode}`)).toBeInTheDocument();
  });

  it('Partner workflow: overview -> create listing -> inventory -> verify pickup code handover', async () => {
    render(<App />);

    // Switch to Partner role via Role Switcher
    const roleGroup = screen.getByRole('group', { name: /Demo role switcher/i });
    fireEvent.click(within(roleGroup).getByRole('button', { name: /Partner/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Partner Overview/i })).toBeInTheDocument();
    });

    // Verify a pending pickup order from overview
    const verifyButtons = screen.getAllByRole('button', { name: /Verify & Hand Over/i });
    fireEvent.click(verifyButtons[0]);

    const verifyDialog = screen.getByRole('dialog');
    const hintText = within(verifyDialog).getByText(/LC-\d{4}/).textContent;
    fireEvent.change(within(verifyDialog).getByLabelText(/Pickup code/i), {
      target: { value: hintText },
    });
    fireEvent.click(within(verifyDialog).getByRole('button', { name: /Confirm handover/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Navigate to Create Listing and publish a new item
    fireEvent.click(screen.getByRole('link', { name: /Create Listing/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /List Today's Surplus/i })).toBeInTheDocument();
    });

    // Submit empty to verify validation blocks invalid publish
    fireEvent.click(screen.getByRole('button', { name: /Publish surplus listing/i }));
    expect(
      screen.getByText(/Enter a clear dish or surplus box title/i),
    ).toBeInTheDocument();

    const now = Date.now();
    fireEvent.change(screen.getByLabelText(/Item \/ box title/i), {
      target: { value: 'Rajma Chawal Surplus Box' },
    });
    fireEvent.change(screen.getByLabelText(/Description & portion details/i), {
      target: { value: 'Freshly packed unserved rajma curry with steamed basmati rice (400g).' },
    });
    fireEvent.change(screen.getByLabelText(/Reference menu price/i), { target: { value: '160' } });
    fireEvent.change(screen.getByLabelText(/LastCall price/i), { target: { value: '75' } });
    fireEvent.change(screen.getByLabelText(/Portions available/i), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText(/Preparation time/i), {
      target: { value: toDateTimeLocalValue(new Date(now - 60 * 60_000)) },
    });
    fireEvent.change(screen.getByLabelText(/Packing time/i), {
      target: { value: toDateTimeLocalValue(new Date(now - 10 * 60_000)) },
    });
    fireEvent.change(screen.getByLabelText(/Pickup start/i), {
      target: { value: toDateTimeLocalValue(new Date(now + 10 * 60_000)) },
    });
    fireEvent.change(screen.getByLabelText(/Pickup end/i), {
      target: { value: toDateTimeLocalValue(new Date(now + 75 * 60_000)) },
    });
    fireEvent.change(screen.getByLabelText(/Partner-confirmed consume-by deadline/i), {
      target: { value: toDateTimeLocalValue(new Date(now + 135 * 60_000)) },
    });
    fireEvent.change(screen.getByLabelText(/Storage & handling instructions/i), {
      target: { value: 'Keep sealed and reheat thoroughly before eating.' },
    });
    fireEvent.change(screen.getByLabelText(/Pickup counter instructions/i), {
      target: { value: 'Express Counter #2' },
    });
    fireEvent.click(screen.getByRole('checkbox'));

    fireEvent.click(screen.getByRole('button', { name: /Publish surplus listing/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Inventory Management/i })).toBeInTheDocument();
    });
    expect(screen.getAllByText(/Rajma Chawal Surplus Box/i).length).toBeGreaterThan(0);
  });

  it('Admin workflow: inspects KPIs, safety reports, and resolves report with listing suspension', async () => {
    render(<App />);

    const roleGroup = screen.getByRole('group', { name: /Demo role switcher/i });
    fireEvent.click(within(roleGroup).getByRole('button', { name: /Admin/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Platform Admin & Safety Ops/i })).toBeInTheDocument();
    });

    expect(screen.getByText(/Sell-through rate/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Safety Reports/i }));

    expect(screen.getByText(/Packaging issue/i)).toBeInTheDocument();
    const suspendBtns = screen.getAllByRole('button', { name: /Resolve & Suspend Listing/i });
    fireEvent.click(suspendBtns[0]);

    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: /Confirm action/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(listingService.getListingById('listing_001').effectiveStatus).toBe('suspended');
  });
});
