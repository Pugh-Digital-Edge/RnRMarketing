/** One period, one source, and bookings from that same group of leads. */
export function jobCost(spend, leads, bookings) {
  if (!Number.isFinite(spend) || spend < 0) return { field: 'spend', error: 'Enter the amount spent, including zero if the traffic was free.' };
  if (!Number.isSafeInteger(leads) || leads < 1) return { field: 'leads', error: 'Enter at least one lead. Count each new inquiry once.' };
  if (!Number.isSafeInteger(bookings) || bookings < 0) return { field: 'bookings', error: 'Enter the number of jobs booked, including zero.' };
  return { perLead: spend / leads, perJob: bookings ? spend / bookings : null };
}
