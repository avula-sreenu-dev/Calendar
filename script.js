let today = new Date();
let currentMonth = today.getMonth();
let currentYear = today.getFullYear();

let selectedDateStr = ""; // Tracks currently open target date "YYYY-MM-DD"
let selectedHourSlot = 0;  // Tracks hour block currently clicked inside Day View

let selectYear = document.getElementById("year");
let selectMonth = document.getElementById("month");
let monthAndYear = document.getElementById("monthAndYear");

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Initialize Global Dashboard Application Components
initDropdowns();
showCalendar(currentMonth, currentYear);

function initDropdowns() {
    // Generate structural jump selection elements dynamically via loops
    let monthOptions = "";
    for (let i = 0; i < 12; i++) {
        monthOptions += `<option value=${i}>${months[i]}</option>`;
    }
    selectMonth.innerHTML = monthOptions;

    let yearOptions = "";
    for (let y = currentYear - 10; y <= currentYear + 10; y++) {
        yearOptions += `<option value=${y}>${y}</option>`;
    }
    selectYear.innerHTML = yearOptions;
}

function next() {
    currentYear = (currentMonth === 11) ? currentYear + 1 : currentYear;
    currentMonth = (currentMonth + 1) % 12;
    showCalendar(currentMonth, currentYear);
}

function previous() {
    currentYear = (currentMonth === 0) ? currentYear - 1 : currentYear;
    currentMonth = (currentMonth === 0) ? 11 : currentMonth - 1;
    showCalendar(currentMonth, currentYear);
}

function jump() {
    currentYear = parseInt(selectYear.value);
    currentMonth = parseInt(selectMonth.value);
    showCalendar(currentMonth, currentYear);
}

function showCalendar(month, year) {
    let firstDay = (new Date(year, month)).getDay();
    let daysInMonth = 32 - new Date(year, month, 32).getDate();

    let tbl = document.getElementById("calendar-body");
    tbl.innerHTML = ""; // Clear canvas grid rows

    monthAndYear.innerHTML = months[month] + " " + year;
    selectYear.value = year;
    selectMonth.value = month;

    let date = 1;
    for (let i = 0; i < 6; i++) {
        let row = document.createElement("tr");

        for (let j = 0; j < 7; j++) {
            if (i === 0 && j < firstDay) {
                let cell = document.createElement("td");
                cell.appendChild(document.createTextNode(""));
                row.appendChild(cell);
            } 
            else if (date > daysInMonth) {
                // Populate balance cells on trailing week to save table lines
                if (j > 0 && j < 7) {
                    while (j < 7) {
                        let cell = document.createElement("td");
                        cell.appendChild(document.createTextNode(""));
                        row.appendChild(cell);
                        j++;
                    }
                }
                break;
            } 
            else {
                let cell = document.createElement("td");
                cell.innerText = date;

                let cellDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(date).padStart(2, '0')}`;
                cell.setAttribute("data-date", cellDateStr);

                // Check for saved events to display indicator lines
                if (localStorage.getItem(cellDateStr)) {
                    cell.classList.add("has-events");
                }

                // Color highlight match flag condition matching system real-time date
                if (date === today.getDate() && year === today.getFullYear() && month === today.getMonth()) {
                    cell.classList.add("bg-today");
                }

                // Attach click controller hook to handle Day-View loading transitions
                cell.onclick = function() {
                    let dStr = this.getAttribute("data-date");
                    if(dStr) switchToDayView(dStr);
                };

                row.appendChild(cell);
                date++;
            }
        }
        if(row.children.length > 0) {
            tbl.appendChild(row);
        }
    }
}

// ── Day View Controller Functions ───────────────────────────────────────────

function switchToDayView(dateStr) {
    selectedDateStr = dateStr;
    document.getElementById("month-view-wrapper").classList.add("d-none");
    document.getElementById("day-view-wrapper").classList.remove("d-none");

    // Format header title text layout "Sunday, May 24, 2026"
    let parts = dateStr.split("-");
    let parsedObj = new Date(parts[0], parts[1] - 1, parts[2]);
    document.getElementById("selected-day-title").innerText = parsedObj.toLocaleDateString('en-US', { 
        weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' 
    });

    renderHourlyTimeline();
}

function switchToMonthView() {
    document.getElementById("day-view-wrapper").classList.add("d-none");
    document.getElementById("month-view-wrapper").classList.remove("d-none");
    showCalendar(currentMonth, currentYear); // Refresh patterns
}

function renderHourlyTimeline() {
    let container = document.getElementById("day-hourly-container");
    container.innerHTML = ""; // Clear old container entries

    // Retrieve storage tracking block mapped to the specific day string
    let dayEvents = JSON.parse(localStorage.getItem(selectedDateStr)) || {};

    // Generate rows tracking hours 0 to 23 (12 AM to 11 PM)
    for (let hour = 0; hour < 24; hour++) {
        let displayHour = hour % 12 === 0 ? 12 : hour % 12;
        let ampm = hour >= 12 ? "PM" : "AM";
        let hourString = `${displayHour} ${ampm}`;

        let row = document.createElement("div");
        row.className = "hour-row";
        row.setAttribute("data-hour", hour);

        let label = document.createElement("div");
        label.className = "hour-label";
        label.innerText = hourString;

        let slot = document.createElement("div");
        slot.className = "hour-slot";

        // Append saved items into timeline row blocks
        if (dayEvents[hour]) {
            dayEvents[hour].forEach(title => {
                let badge = document.createElement("div");
                badge.className = "event-badge";
                badge.innerText = title;
                slot.appendChild(badge);
            });
        }

        row.appendChild(label);
        row.appendChild(slot);

        // Click row behavior triggers pop-up modal directly without window navigation
        row.onclick = function() {
            selectedHourSlot = parseInt(this.getAttribute("data-hour"));
            openEventModal(hourString);
        };

        container.appendChild(row);
    }
}

// ── Modal Storage Handling ───────────────────────────────────────────────────

function openEventModal(hourString) {
    document.getElementById("eventTitle").value = ""; // Reset input layout
    
    let parts = selectedDateStr.split("-");
    let dayObj = new Date(parts[0], parts[1] - 1, parts[2]);
    let dateLabel = dayObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    
    // Set text strings inside modal labels to match Google Calendar specifications
    document.getElementById("modal-date-string").innerText = `${dateLabel} · ${hourString} – ${parseInt(hourString) + 1} ${hourString.split(' ')[1]}`;
    
    // Launch Bootstrap component modal overlay directly onto current window viewport
    $('#eventModal').modal('show');
}

function saveEvent() {
    let title = document.getElementById("eventTitle").value.trim();
    if (!title) title = "(No title)"; // Fallback default pattern

    let dayEvents = JSON.parse(localStorage.getItem(selectedDateStr)) || {};
    if (!dayEvents[selectedHourSlot]) {
        dayEvents[selectedHourSlot] = [];
    }
    dayEvents[selectedHourSlot].push(title);

    // Save tracking records directly into local storage container mapped by date string key
    localStorage.setItem(selectedDateStr, JSON.stringify(dayEvents));

    // Close Modal overlay container and refresh timeline values
    $('#eventModal').modal('hide');
    renderHourlyTimeline();
}