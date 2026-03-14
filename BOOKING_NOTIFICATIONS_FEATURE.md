# Shipment Booking Confirmation with Notifications

## Overview

When customers book a shipment through LogyShip, they receive:
1. **Email Confirmation** - Detailed HTML email with shipment details and tracking number
2. **SMS Notification** - Quick text message with tracking number and tracking link
3. **In-App Confirmation Dialog** - Visual confirmation with next steps and tracking information

## Customer Booking Flow

### 1. Customer Books a Shipment
- Navigate to **Book Shipment** page
- Fill in shipment details (origin, destination, cargo type, etc.)
- Click **Book Now**

### 2. Backend Processing
When the shipment is created:
- Tracking number is generated: `LS{YYYYMMDD}{8-char-hex}`
- Confirmation message is created with booking details
- Email notification is sent (if email configured)
- SMS notification is sent (if phone configured)
- API returns confirmation data with tracking number

### 3. Frontend Confirmation Dialog
Customers see a beautiful confirmation dialog showing:
- **Tracking Number** (in prominent card)
- **Confirmation Message** (title and description)
- **Shipment Details** (from, to, cargo type, priority, status)
- **Notifications Status** (which notifications were sent)
- **Next Steps** (4 step-by-step process)

## Frontend Components

### [ShipmentsPage.tsx](src/pages/ShipmentsPage.tsx)

**New State Variables:**
```typescript
const [confirmationData, setConfirmationData] = useState<any>(null);
const [showConfirmation, setShowConfirmation] = useState(false);
```

**Updated handleCreateShipment():**
- After successful shipment creation, extracts confirmation data from response
- Sets `confirmationData` state with tracking number and message details
- Shows confirmation dialog instead of simple toast

**New Confirmation Dialog:**
- Displays tracking number in eye-catching blue card
- Shows all shipment details in organized sections
- Lists notification delivery status (email/SMS)
- Provides next steps for customer

## Backend API Changes

### POST `/api/shipments/` - Enhanced Response

**Request (same as before):**
```json
{
  "origin": "New York",
  "destination": "Los Angeles",
  "cargo_type": "Electronics",
  "weight_kg": 25.5,
  "priority": "high"
}
```

**Response (NEW):**
```json
{
  "message": "Shipment created successfully",
  "tracking_number": "LS202602233B661BAE",
  "shipment": { /* shipment object */ },
  "notifications": {
    "email_sent": false,
    "sms_sent": false,
    "confirmation_message": {
      "type": "booking_confirmation",
      "title": "Shipment Booked Successfully",
      "message": "Your shipment from New York to Los Angeles has been booked successfully.",
      "tracking_number": "LS202602233B661BAE",
      "details": {
        "origin": "New York",
        "destination": "Los Angeles",
        "cargo_type": "Electronics",
        "priority": "high",
        "status": "PENDING",
        "created_at": "2026-02-23T12:34:56"
      },
      "next_steps": [
        "Your shipment is pending driver assignment",
        "You will receive email and SMS updates",
        "Use your tracking number to check status anytime",
        "Track at: logyship.com/track/LS202602233B661BAE"
      ]
    }
  }
}
```

### Backend Routes File: [routes/shipments.py](backend/routes/shipments.py)

**Updated create_shipment() function:**
- Imports notification utilities
- Generates tracking number
- After shipment creation, calls:
  - `send_booking_confirmation_email()` - sends HTML email
  - `send_sms_confirmation()` - sends SMS (simulated in dev)
  - `create_confirmation_message()` - prepares UI data
- Returns comprehensive response with all notification data

## Notification Utilities

### File: [backend/utils/notifications.py](backend/utils/notifications.py)

**Functions:**

#### 1. `send_booking_confirmation_email(customer_email, customer_name, tracking_number, shipment_details)`
- **Purpose:** Send detailed HTML email to customer
- **Returns:** True if successful, False on failure
- **Email Features:**
  - Professional HTML template with LogyShip branding
  - Tracking number in prominent section
  - Shipment details table
  - Status badge
  - Next steps information
  - Plain text fallback
- **Configuration:** Uses environment variables
  - `SMTP_SERVER` (default: smtp.gmail.com)
  - `SMTP_PORT` (default: 587)
  - `SENDER_EMAIL` (default: logyship.notifications@gmail.com)
  - `SENDER_PASSWORD` (default: logyship-notifications-2024)

#### 2. `send_sms_confirmation(phone_number, tracking_number, origin, destination)`
- **Purpose:** Send SMS confirmation to customer's phone
- **Returns:** True if successful, False on failure
- **Development:** Logs SMS to console (simulated)
- **Production:** Can integrate with Twilio, AWS SNS, etc.
- **Message Format:**
  ```
  LogyShip Booking Confirmation
  Tracking #: LS202602233B661BAE
  Route: New York → Los Angeles
  Status: PENDING
  Track: logyship.com/track/LS202602233B661BAE
  ```

#### 3. `create_confirmation_message(tracking_number, shipment_details)`
- **Purpose:** Create structured confirmation message for frontend UI
- **Returns:** Dictionary with all confirmation details
- **Used By:** Frontend to render confirmation dialog

## Confirmation Dialog UI

### Structure:

```
┌─ Confirmation Dialog ────────────────────┐
│                                          │
│  ✓ Booking Confirmed!                   │
│                                          │
│  ┌── TRACKING NUMBER ──────────┐         │
│  │ LS202602233B661BAE          │         │
│  │ Save this number to track   │         │
│  └─────────────────────────────┘         │
│                                          │
│  ┌─ Confirmation Message ──────┐         │
│  │ Shipment Booked Successfully│         │
│  │ Your shipment from New York │         │
│  │ to Los Angeles has been     │         │
│  │ booked successfully.        │         │
│  └─────────────────────────────┘         │
│                                          │
│  ┌─ Shipment Details ──────────┐         │
│  │ From: New York              │         │
│  │ To: Los Angeles             │         │
│  │ Cargo: Electronics          │         │
│  │ Priority: HIGH              │         │
│  │ Status: PENDING             │         │
│  └─────────────────────────────┘         │
│                                          │
│  ┌─ Notifications Sent ────────┐         │
│  │ ✓ Email sent to your email  │         │
│  │ ◯ SMS (not configured)      │         │
│  └─────────────────────────────┘         │
│                                          │
│  ┌─ What's Next? ──────────────┐         │
│  │ 1. Your shipment is pending │         │
│  │    driver assignment        │         │
│  │ 2. You will receive email   │         │
│  │    and SMS updates          │         │
│  │ 3. Use your tracking number │         │
│  │    to check status anytime  │         │
│  │ 4. Track at:                │         │
│  │    logyship.com/track/...   │         │
│  └─────────────────────────────┘         │
│                                          │
│     [Done - View My Shipments]           │
│                                          │
└──────────────────────────────────────────┘
```

### Colors & Styling:
- **Tracking Number Card:** Blue gradient background (#0066cc)
- **Confirmation Message:** Green background (success)
- **Shipment Details:** Gray background with table layout
- **Notifications:** Blue background
- **Next Steps:** Purple background with numbered list

## Testing

### Test Script: [test_booking_notification.py](test_booking_notification.py)

Run the test:
```bash
cd f:\logyyship\app
.venv\Scripts\python.exe test_booking_notification.py
```

**Test Output:**
```
=== BOOKING CONFIRMATION TEST ===
Status: 201
Tracking Number: LS202602233B661BAE
Message: Shipment created successfully

=== NOTIFICATIONS ===
Email Sent: False
SMS Sent: False

=== CONFIRMATION MESSAGE ===
Title: Shipment Booked Successfully
Message: Your shipment from New York to Los Angeles has been booked successfully.

Next Steps: 4 steps provided
  1. Your shipment is pending driver assignment
  2. You will receive email and SMS updates
  3. Use your tracking number to check status anytime
  4. Track at: logyship.com/track/LS202602233B661BAE
```

## Production Configuration

### Email Configuration

Set these environment variables in `.env`:
```bash
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
SENDER_EMAIL=your-email@gmail.com
SENDER_PASSWORD=your-app-password
```

For Gmail:
1. Enable 2-Factor Authentication
2. Generate App Password at: https://myaccount.google.com/apppasswords
3. Use App Password instead of regular password

### SMS Configuration

To enable SMS, integrate with SMS service provider (e.g., Twilio):

```python
# In notifications.py - replace simulated SMS with actual service
from twilio.rest import Client

client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
message = client.messages.create(
    from_=TWILIO_PHONE_NUMBER,
    to=phone_number,
    body=sms_message
)
```

## User Flow Summary

1. **Customer books shipment** → Book Now button
2. **Backend creates shipment** → Generates tracking number
3. **Notifications sent** → Email + SMS (configured)
4. **Dialog shows confirmation** → With all details
5. **Customer saves tracking number** → For future reference
6. **Customer views shipments** → Can see booking status
7. **Customer tracks shipment** → Uses tracking number on track page

## Future Enhancements

- [ ] Email template customization
- [ ] SMS template customization
- [ ] Notification preferences (customer can opt-in/out)
- [ ] Real-time push notifications
- [ ] Shipment status update emails
- [ ] Delivery confirmation emails
- [ ] Multi-language email templates
- [ ] Webhook support for third-party integrations
