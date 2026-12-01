# Step 07: Booking

**When:** Wed 3 Dec

**Reference screenshot:** `reference/03-hotel-card-jw.jpg`. To show it to ILMUcode, switch to ilmu-glm-5.3-flash, attach it, and say "Make it look like this". Then switch back.

Copy everything in the box into ILMUcode (model: ilmu-glm-5.3):

```text
Build the booking widget in src/ui/booking.js and put it in the hotel card (see reference/03-hotel-card-jw.jpg).

- Shared state: adults (1–8, default 2), children (0–8, default 0), check-in (today + 7 days), check-out (today + 9 days), arrival time (15:00).
- Steppers (− / +) for adults and children, date inputs, a time input and a "Preview light" button: hour before 7 or from 19 → switch to night, otherwise day, with a toast "Arriving at 21:00: it will be dark — lamps on."
- A summary line "2 guests · 2 nights" (amber "check dates" if check-out isn't after check-in).
- Buttons: "Booking.com ↗" opens https://www.booking.com/searchresults.html with ss = hotel name, checkin, checkout (YYYY-MM-DD), group_adults, group_children, no_rooms=1 and one age=8 per child. "Official site ↗" opens the hotel's link (greyed out if none). Both open in a new tab.
- Each room row's badge shows green "fits N" if guests ≤ max, amber "max N" otherwise, and updates when guests change.
- A compact version (no time row) will also be used in the room panel.

Check: 3 adults makes the Superior Twin badge say "max 2". Then push it to GitHub.
```

When it works and you've checked it in the browser, type: **Push it to GitHub.**
