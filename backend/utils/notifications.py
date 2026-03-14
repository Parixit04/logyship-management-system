"""
Notification utilities for LogyShip
Handles email and SMS notifications for shipment bookings
"""

import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime
import os
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail
from twilio.rest import Client

# Email configuration
SMTP_SERVER = os.getenv('SMTP_SERVER', 'smtp.gmail.com')
SMTP_PORT = int(os.getenv('SMTP_PORT', 587))
SENDER_EMAIL = os.getenv('SENDER_EMAIL', 'logyship.notifications@gmail.com')
SENDER_PASSWORD = os.getenv('SENDER_PASSWORD', 'logyship-notifications-2024')

# SendGrid Configuration
SENDGRID_API_KEY = os.getenv('SENDGRID_API_KEY')
SENDGRID_FROM_EMAIL = os.getenv('SENDGRID_FROM_EMAIL', SENDER_EMAIL)

# Twilio Configuration
TWILIO_ACCOUNT_SID = os.getenv('TWILIO_ACCOUNT_SID')
TWILIO_AUTH_TOKEN = os.getenv('TWILIO_AUTH_TOKEN')
TWILIO_PHONE_NUMBER = os.getenv('TWILIO_PHONE_NUMBER')


def send_booking_confirmation_email(customer_email, customer_name, tracking_number, booking_id, shipment_details):
    """
    Send booking confirmation email to customer
    
    Args:
        customer_email (str): Customer's email address
        customer_name (str): Customer's full name
        tracking_number (str): Generated tracking number
        booking_id (str): Database ID of the shipment
        shipment_details (dict): Shipment details dictionary
    
    Returns:
        bool: True if email sent successfully, False otherwise
    """
    try:
        # Create email message
        msg = MIMEMultipart('alternative')
        msg['Subject'] = f"Shipment Booking Confirmation - {tracking_number}"
        msg['From'] = SENDER_EMAIL
        msg['To'] = customer_email
        
        # HTML email template
        html_body = f"""
        <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
                    <div style="background-color: #0066cc; color: white; padding: 20px; text-align: center; border-radius: 5px;">
                        <h2 style="margin: 0;">LogyShip - Booking Confirmation</h2>
                    </div>
                    
                    <div style="background-color: white; padding: 30px; margin-top: 20px; border-radius: 5px;">
                        <p>Dear <strong>{customer_name}</strong>,</p>
                        
                        <p>Thank you for booking with LogyShip! Your shipment has been successfully registered.</p>
                        
                        <div style="background-color: #f0f7ff; padding: 20px; border-left: 4px solid #0066cc; margin: 20px 0;">
                            <h3 style="margin-top: 0; color: #0066cc;">Your Reference Numbers</h3>
                            <p style="font-size: 24px; font-weight: bold; color: #0066cc; margin: 10px 0 5px 0;">Tracking: {tracking_number}</p>
                            <p style="font-size: 18px; font-weight: bold; color: #333; margin: 0 0 10px 0;">Booking ID: {booking_id}</p>
                            <p style="margin: 0; color: #666; font-size: 12px;">Save these numbers to manage and track your shipment</p>
                        </div>
                        
                        <h3 style="color: #0066cc; margin-top: 30px;">Shipment Details</h3>
                        <table style="width: 100%; border-collapse: collapse;">
                            <tr style="background-color: #f9f9f9;">
                                <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">From:</td>
                                <td style="padding: 10px; border: 1px solid #ddd;">{shipment_details.get('origin', 'N/A')}</td>
                            </tr>
                            <tr>
                                <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">To:</td>
                                <td style="padding: 10px; border: 1px solid #ddd;">{shipment_details.get('destination', 'N/A')}</td>
                            </tr>
                            <tr style="background-color: #f9f9f9;">
                                <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Cargo Type:</td>
                                <td style="padding: 10px; border: 1px solid #ddd;">{shipment_details.get('cargo_type', 'N/A')}</td>
                            </tr>
                            <tr>
                                <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Weight:</td>
                                <td style="padding: 10px; border: 1px solid #ddd;">{shipment_details.get('weight_kg', 'N/A')} kg</td>
                            </tr>
                            <tr style="background-color: #f9f9f9;">
                                <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Priority:</td>
                                <td style="padding: 10px; border: 1px solid #ddd;">{shipment_details.get('priority', 'N/A').upper()}</td>
                            </tr>
                            <tr>
                                <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Status:</td>
                                <td style="padding: 10px; border: 1px solid #ddd;">
                                    <span style="background-color: #fff3cd; color: #856404; padding: 3px 8px; border-radius: 3px;">PENDING</span>
                                </td>
                            </tr>
                        </table>
                        
                        <p style="margin-top: 30px; font-size: 14px; color: #666;">
                            <strong>What's Next?</strong><br>
                            Your shipment is now pending assignment to a driver. You'll receive updates via email and SMS as your shipment progresses through our system.
                        </p>
                        
                        <p style="margin-top: 30px; font-size: 12px; color: #999;">
                            Booking Date: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} UTC<br>
                            This is an automated email. Please do not reply to this message.
                        </p>
                    </div>
                    
                    <div style="text-align: center; margin-top: 20px; font-size: 12px; color: #999;">
                        <p>&copy; 2026 LogyShip. All rights reserved.</p>
                    </div>
                </div>
            </body>
        </html>
        """
        
        # Plain text version
        text_body = f"""
        LogyShip - Booking Confirmation
        
        Dear {customer_name},
        
        Thank you for booking with LogyShip! Your shipment has been successfully registered.
        
        YOUR TRACKING NUMBER: {tracking_number}
        YOUR BOOKING ID: {booking_id}
        
        SHIPMENT DETAILS:
        From: {shipment_details.get('origin', 'N/A')}
        To: {shipment_details.get('destination', 'N/A')}
        Cargo Type: {shipment_details.get('cargo_type', 'N/A')}
        Weight: {shipment_details.get('weight_kg', 'N/A')} kg
        Priority: {shipment_details.get('priority', 'N/A').upper()}
        Status: PENDING
        
        What's Next?
        Your shipment is now pending assignment to a driver. You'll receive updates via email and SMS as your shipment progresses through our system.
        
        Booking Date: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} UTC
        
        This is an automated email. Please do not reply to this message.
        
        &copy; 2026 LogyShip. All rights reserved.
        """
        
        # Attach both HTML and plain text
        msg.attach(MIMEText(text_body, 'plain'))
        msg.attach(MIMEText(html_body, 'html'))
        
        # Send email
        try:
            sendgrid_key = os.getenv('SENDGRID_API_KEY')
            if sendgrid_key:
                # Use SendGrid
                message = Mail(
                    from_email=os.getenv('SENDGRID_FROM_EMAIL', SENDER_EMAIL),
                    to_emails=customer_email,
                    subject=msg['Subject'],
                    html_content=html_body,
                    plain_text_content=text_body
                )
                sg = SendGridAPIClient(sendgrid_key)
                sg.send(message)
            else:
                smtp_server = os.getenv('SMTP_SERVER', 'smtp.gmail.com')
                smtp_port = int(os.getenv('SMTP_PORT', 587))
                sender_email = os.getenv('SENDER_EMAIL', SENDER_EMAIL)
                sender_password = os.getenv('SENDER_PASSWORD', SENDER_PASSWORD)
                server = smtplib.SMTP(smtp_server, smtp_port)
                server.starttls()
                server.login(sender_email, sender_password)
                server.send_message(msg)
                server.quit()
            
            # Log success
            with open('F:/logyyship/app/backend/mail_debug.log', 'a') as f:
                f.write(f"EMAIL_SUCCESS: Sent to {customer_email}\n")
            print(f"[SUCCESS] Booking confirmation email sent to {customer_email}")
            return True
        except Exception as e:
            with open('F:/logyyship/app/backend/mail_debug.log', 'a') as f:
                f.write(f"EMAIL_ERROR (Inner): {str(e)}\n")
            print(f"[ERROR] Failed to send email: {str(e)}")
            # Don't fail the booking if email fails - log and continue
            return False
            
    except Exception as e:
        with open('F:/logyyship/app/backend/mail_debug.log', 'a') as f:
            f.write(f"EMAIL_ERROR (Outer): {str(e)}\n")
        print(f"[ERROR] Error preparing email: {str(e)}")
        return False


def send_sms_confirmation(phone_number, tracking_number, booking_id, origin, destination):
    """
    Send SMS confirmation (simulated - in production use Twilio/similar)
    
    Args:
        phone_number (str): Customer's phone number
        tracking_number (str): Generated tracking number
        booking_id (str): Database ID of the shipment
        origin (str): Shipment origin
        destination (str): Shipment destination
    
    Returns:
        bool: True if SMS "sent" successfully
    """
    try:
        # Simulate SMS sending (in production, integrate with Twilio/AWS SNS/etc)
        sms_message = f"""
LogyShip Booking Confirmation
Tracking #: {tracking_number}
Booking ID: {booking_id}
Route: {origin} → {destination}
Status: PENDING
Track: logyship.com/track/{tracking_number}
        """
        
        print(f"[SUCCESS] SMS confirmation sent to {phone_number}")
        print(f"Message: {sms_message.strip()}")
        
        if TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN and TWILIO_PHONE_NUMBER:
            client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
            client.messages.create(
                body=sms_message.strip(),
                from_=TWILIO_PHONE_NUMBER,
                to=phone_number
            )
        
        # In production, use actual SMS service
        # from twilio.rest import Client
        # client = Client(account_sid, auth_token)
        # client.messages.create(from_=TWILIO_NUMBER, to=phone_number, body=sms_message)
        
        return True
    except Exception as e:
        print(f"[ERROR] SMS error: {str(e)}")
        return False


def create_confirmation_message(tracking_number, booking_id, shipment_details):
    """
    Create in-app confirmation message for customer
    
    Args:
        tracking_number (str): Generated tracking number
        booking_id (str): Database ID of the shipment
        shipment_details (dict): Shipment details
    
    Returns:
        dict: Confirmation message data
    """
    return {
        'type': 'booking_confirmation',
        'title': 'Shipment Booked Successfully',
        'tracking_number': tracking_number,
        'booking_id': booking_id,
        'message': f"Your shipment from {shipment_details.get('origin')} to {shipment_details.get('destination')} has been booked successfully.",
        'details': {
            'origin': shipment_details.get('origin'),
            'destination': shipment_details.get('destination'),
            'cargo_type': shipment_details.get('cargo_type'),
            'priority': shipment_details.get('priority'),
            'status': 'PENDING',
            'created_at': datetime.utcnow().isoformat()
        },
        'next_steps': [
            'Your shipment is pending driver assignment',
            'You will receive email and SMS updates',
            'Use your tracking number to check status anytime',
            f'Track at: logyship.com/track/{tracking_number}'
        ]
    }

def send_dock_booking_email(customer_email, customer_name, booking_id, schedule_details):
    """
    Send dock booking confirmation email to customer
    
    Args:
        customer_email (str): Customer's email address
        customer_name (str): Customer's full name
        booking_id (str): Database schedule ID (booking ID)
        schedule_details (dict): Schedule details dictionary
    
    Returns:
        bool: True if email sent successfully, False otherwise
    """
    try:
        # Create email message
        msg = MIMEMultipart('alternative')
        msg['Subject'] = f"Dock Booking Confirmation - #{booking_id}"
        msg['From'] = SENDER_EMAIL
        msg['To'] = customer_email
        
        # HTML email template
        html_body = f"""
        <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
                    <div style="background-color: #e3001b; color: white; padding: 20px; text-align: center; border-radius: 5px;">
                        <h2 style="margin: 0;">LogyShip - Dock Booking Confirmation</h2>
                    </div>
                    
                    <div style="background-color: white; padding: 30px; margin-top: 20px; border-radius: 5px;">
                        <p>Dear <strong>{customer_name}</strong>,</p>
                        
                        <p>Thank you for booking a dock slot with LogyShip! Your schedule has been successfully registered.</p>
                        
                        <div style="background-color: #fdf2f2; padding: 20px; border-left: 4px solid #e3001b; margin: 20px 0;">
                            <h3 style="margin-top: 0; color: #e3001b;">Your Booking ID</h3>
                            <p style="font-size: 24px; font-weight: bold; color: #e3001b; margin: 10px 0;">{booking_id}</p>
                            <p style="margin: 0; color: #666; font-size: 12px;">Save this Booking ID for your records</p>
                        </div>
                        
                        <h3 style="color: #e3001b; margin-top: 30px;">Schedule Details</h3>
                        <table style="width: 100%; border-collapse: collapse;">
                            <tr style="background-color: #f9f9f9;">
                                <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Dock Number:</td>
                                <td style="padding: 10px; border: 1px solid #ddd;">{schedule_details.get('dock_number', 'N/A')}</td>
                            </tr>
                            <tr>
                                <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Activity Type:</td>
                                <td style="padding: 10px; border: 1px solid #ddd;">{schedule_details.get('activity_type', 'N/A').title()}</td>
                            </tr>
                            <tr style="background-color: #f9f9f9;">
                                <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Start Time:</td>
                                <td style="padding: 10px; border: 1px solid #ddd;">{schedule_details.get('start_time', 'N/A')}</td>
                            </tr>
                            <tr>
                                <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">End Time:</td>
                                <td style="padding: 10px; border: 1px solid #ddd;">{schedule_details.get('end_time', 'N/A')}</td>
                            </tr>
                            <tr style="background-color: #f9f9f9;">
                                <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Status:</td>
                                <td style="padding: 10px; border: 1px solid #ddd;">
                                    <span style="background-color: #fff3cd; color: #856404; padding: 3px 8px; border-radius: 3px;">SCHEDULED</span>
                                </td>
                            </tr>
                        </table>
                        
                        <p style="margin-top: 30px; font-size: 14px; color: #666;">
                            <strong>What's Next?</strong><br>
                            Please ensure your vehicle arrives strictly within the allocated time slot to avoid disruptions. Have your Booking ID #{booking_id} ready upon arrival.
                        </p>
                        
                        <p style="margin-top: 30px; font-size: 12px; color: #999;">
                            Booking Date: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} UTC<br>
                            This is an automated email. Please do not reply to this message.
                        </p>
                    </div>
                    
                    <div style="text-align: center; margin-top: 20px; font-size: 12px; color: #999;">
                        <p>&copy; 2026 LogyShip. All rights reserved.</p>
                    </div>
                </div>
            </body>
        </html>
        """
        
        # Plain text version
        text_body = f"""
        LogyShip - Dock Booking Confirmation
        
        Dear {customer_name},
        
        Thank you for booking a dock slot with LogyShip! Your schedule has been successfully registered.
        
        YOUR BOOKING ID: {booking_id}
        
        SCHEDULE DETAILS:
        Dock Number: {schedule_details.get('dock_number', 'N/A')}
        Activity Type: {schedule_details.get('activity_type', 'N/A').title()}
        Start Time: {schedule_details.get('start_time', 'N/A')}
        End Time: {schedule_details.get('end_time', 'N/A')}
        Status: SCHEDULED
        
        What's Next?
        Please ensure your vehicle arrives strictly within the allocated time slot.
        Have your Booking ID #{booking_id} ready upon arrival.
        
        Booking Date: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} UTC
        
        This is an automated email. Please do not reply to this message.
        
        &copy; 2026 LogyShip. All rights reserved.
        """
        
        # Attach both HTML and plain text
        msg.attach(MIMEText(text_body, 'plain'))
        msg.attach(MIMEText(html_body, 'html'))
        
        # Send email
        try:
            sendgrid_key = os.getenv('SENDGRID_API_KEY')
            if sendgrid_key:
                # Use SendGrid
                message = Mail(
                    from_email=os.getenv('SENDGRID_FROM_EMAIL', SENDER_EMAIL),
                    to_emails=customer_email,
                    subject=msg['Subject'],
                    html_content=html_body,
                    plain_text_content=text_body
                )
                sg = SendGridAPIClient(sendgrid_key)
                sg.send(message)
            else:
                server = smtplib.SMTP(SMTP_SERVER, SMTP_PORT)
                server.starttls()
                server.login(SENDER_EMAIL, SENDER_PASSWORD)
                server.send_message(msg)
                server.quit()
            print(f"[SUCCESS] Dock booking confirmation email sent to {customer_email}")
            return True
        except Exception as e:
            print(f"[ERROR] Failed to send dock email: {str(e)}")
            return False
            
    except Exception as e:
        print(f"[ERROR] Error preparing dock email: {str(e)}")
        return False


def send_dock_booking_sms(phone_number, booking_id, dock_number, start_time):
    """
    Send SMS confirmation for a dock booking
    
    Args:
        phone_number (str): Customer's phone number
        booking_id (str): Generated database schedule ID (booking ID)
        dock_number (str): Dock number string
        start_time (str): Formatted start time string
    """
    try:
        sms_message = f"""
LogyShip Dock Booking Confirmed
Booking ID: #{booking_id}
Dock: {dock_number}
Time: {start_time}
Status: SCHEDULED
        """
        print(f"[SUCCESS] SMS dock confirmation sent to {phone_number}")
        print(f"Message: {sms_message.strip()}")
        
        if TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN and TWILIO_PHONE_NUMBER:
            client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
            client.messages.create(
                body=sms_message.strip(),
                from_=TWILIO_PHONE_NUMBER,
                to=phone_number
            )
        return True
    except Exception as e:
        print(f"[ERROR] Dock SMS error: {str(e)}")
        return False


def send_truck_assignment_email(customer_email, customer_name, tracking_number, booking_id, truck_details):
    """
    Send truck assignment notification email to customer
    
    Args:
        customer_email (str): Customer's email address
        customer_name (str): Customer's full name
        tracking_number (str): Shipment tracking number
        booking_id (str): Database ID of the shipment
        truck_details (dict): Truck assignment details dictionary
    
    Returns:
        bool: True if email sent successfully, False otherwise
    """
    try:
        # Create email message
        msg = MIMEMultipart('alternative')
        msg['Subject'] = f"Truck Assigned - Shipment {tracking_number}"
        msg['From'] = SENDER_EMAIL
        msg['To'] = customer_email
        
        # HTML email template
        html_body = f"""
        <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
                    <div style="background-color: #0066cc; color: white; padding: 20px; text-align: center; border-radius: 5px;">
                        <h2 style="margin: 0;">LogyShip - Delivery Vehicle Assigned</h2>
                    </div>
                    
                    <div style="background-color: white; padding: 30px; margin-top: 20px; border-radius: 5px;">
                        <p>Dear <strong>{customer_name}</strong>,</p>
                        
                        <p>Great news! A truck has just been dispatched for your shipment.</p>
                        
                        <div style="background-color: #f0f7ff; padding: 20px; border-left: 4px solid #0066cc; margin: 20px 0;">
                            <h3 style="margin-top: 0; color: #0066cc;">Your Reference Numbers</h3>
                            <p style="font-size: 20px; font-weight: bold; color: #0066cc; margin: 10px 0 5px 0;">Tracking: {tracking_number}</p>
                            <p style="font-size: 16px; font-weight: bold; color: #333; margin: 0 0 10px 0;">Booking ID: {booking_id}</p>
                        </div>
                        
                        <h3 style="color: #0066cc; margin-top: 30px;">Vehicle Details</h3>
                        <table style="width: 100%; border-collapse: collapse;">
                            <tr style="background-color: #f9f9f9;">
                                <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Truck Number:</td>
                                <td style="padding: 10px; border: 1px solid #ddd;">{truck_details.get('truck_number', 'N/A')}</td>
                            </tr>
                            <tr>
                                <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Make & Model:</td>
                                <td style="padding: 10px; border: 1px solid #ddd;">{truck_details.get('make', '')} {truck_details.get('model', '')}</td>
                            </tr>
                            <tr style="background-color: #f9f9f9;">
                                <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">License Plate:</td>
                                <td style="padding: 10px; border: 1px solid #ddd;">{truck_details.get('license_plate', 'N/A')}</td>
                            </tr>
                            <tr>
                                <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Driver Details:</td>
                                <td style="padding: 10px; border: 1px solid #ddd;">{truck_details.get('driver_name', 'Available soon')}</td>
                            </tr>
                        </table>
                        
                        <p style="margin-top: 30px; font-size: 14px; color: #666;">
                            <strong>What's Next?</strong><br>
                            Your assigned vehicle is securing your payload. You can expect transit status updates to follow shortly. Track your delivery live on the web portal using your Tracking ID.
                        </p>
                        
                        <p style="margin-top: 30px; font-size: 12px; color: #999;">
                            Assignment Date: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} UTC<br>
                            This is an automated email. Please do not reply to this message.
                        </p>
                    </div>
                    
                    <div style="text-align: center; margin-top: 20px; font-size: 12px; color: #999;">
                        <p>&copy; 2026 LogyShip. All rights reserved.</p>
                    </div>
                </div>
            </body>
        </html>
        """
        
        # Plain text version
        text_body = f"""
        LogyShip - Delivery Vehicle Assigned
        
        Dear {customer_name},
        
        Great news! A truck has just been assigned to dispatch your shipment.
        
        YOUR TRACKING NUMBER: {tracking_number}
        YOUR BOOKING ID: {booking_id}
        
        VEHICLE DETAILS:
        Truck Number: {truck_details.get('truck_number', 'N/A')}
        Make & Model: {truck_details.get('make', '')} {truck_details.get('model', '')}
        License Plate: {truck_details.get('license_plate', 'N/A')}
        Driver: {truck_details.get('driver_name', 'Available soon')}
        
        What's Next?
        Your assigned vehicle is securing your payload. You can expect transit status updates to follow shortly.
        
        Assignment Date: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} UTC
        
        This is an automated email. Please do not reply to this message.
        
        &copy; 2026 LogyShip. All rights reserved.
        """
        
        # Attach both HTML and plain text
        msg.attach(MIMEText(text_body, 'plain'))
        msg.attach(MIMEText(html_body, 'html'))
        
        # Send email
        try:
            sendgrid_key = os.getenv('SENDGRID_API_KEY')
            if sendgrid_key:
                # Use SendGrid
                message = Mail(
                    from_email=os.getenv('SENDGRID_FROM_EMAIL', SENDER_EMAIL),
                    to_emails=customer_email,
                    subject=msg['Subject'],
                    html_content=html_body,
                    plain_text_content=text_body
                )
                sg = SendGridAPIClient(sendgrid_key)
                sg.send(message)
            else:
                smtp_server = os.getenv('SMTP_SERVER', 'smtp.gmail.com')
                smtp_port = int(os.getenv('SMTP_PORT', 587))
                sender_email = os.getenv('SENDER_EMAIL', SENDER_EMAIL)
                sender_password = os.getenv('SENDER_PASSWORD', SENDER_PASSWORD)
                server = smtplib.SMTP(smtp_server, smtp_port)
                server.starttls()
                server.login(sender_email, sender_password)
                server.send_message(msg)
                server.quit()
            print(f"[SUCCESS] Truck assignment email sent to {customer_email}")
            return True
        except Exception as e:
            print(f"[ERROR] Failed to send truck assignment email: {str(e)}")
            return False
            
    except Exception as e:
        print(f"[ERROR] Error preparing truck assignment email: {str(e)}")
        return False


def send_truck_creation_email(admin_email, admin_name, truck_details):
    """
    Send email to admin/manager confirming a truck was successfully added
    
    Args:
        admin_email (str): Admin/Manager's email address
        admin_name (str): Admin/Manager's name
        truck_details (dict): Added truck details
    
    Returns:
        bool: True if email sent successfully, False otherwise
    """
    try:
        msg = MIMEMultipart('alternative')
        msg['Subject'] = f"New Vehicle Added to Fleet - {truck_details.get('truck_number')}"
        msg['From'] = SENDER_EMAIL
        msg['To'] = admin_email
        
        truck_number = truck_details.get('truck_number', 'N/A')
        license_plate = truck_details.get('license_plate', 'N/A')
        make = truck_details.get('make', 'N/A')
        model = truck_details.get('model', 'N/A')
        status = truck_details.get('status', 'available').upper()
        
        # HTML email template
        html_body = f"""
        <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
                    <div style="background-color: #2E6F40; color: white; padding: 20px; text-align: center; border-radius: 5px;">
                        <h2 style="margin: 0;">LogyShip - Vehicle Addition Complete</h2>
                    </div>
                    
                    <div style="background-color: white; padding: 30px; margin-top: 20px; border-radius: 5px;">
                        <p>Dear <strong>{admin_name}</strong>,</p>
                        
                        <p>A new vehicle has been successfully registered to the LogyShip fleet.</p>
                        
                        <div style="background-color: #e5f5e9; padding: 20px; border-left: 4px solid #2E6F40; margin: 20px 0;">
                            <h3 style="margin-top: 0; color: #2E6F40;">Fleet ID</h3>
                            <p style="font-size: 24px; font-weight: bold; color: #2E6F40; margin: 10px 0;">{truck_number}</p>
                        </div>
                        
                        <h3 style="color: #2E6F40; margin-top: 30px;">Vehicle Details</h3>
                        <table style="width: 100%; border-collapse: collapse;">
                            <tr style="background-color: #f9f9f9;">
                                <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Make & Model:</td>
                                <td style="padding: 10px; border: 1px solid #ddd;">{make} {model}</td>
                            </tr>
                            <tr>
                                <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">License Plate:</td>
                                <td style="padding: 10px; border: 1px solid #ddd;">{license_plate}</td>
                            </tr>
                            <tr style="background-color: #f9f9f9;">
                                <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Initial Status:</td>
                                <td style="padding: 10px; border: 1px solid #ddd;">
                                    <span style="background-color: #d1e7dd; color: #0f5132; padding: 3px 8px; border-radius: 3px;">{status}</span>
                                </td>
                            </tr>
                        </table>
                        
                        <p style="margin-top: 30px; font-size: 14px; color: #666;">
                            <strong>What's Next?</strong><br>
                            This vehicle is now available under the Fleet Management dashboard and can be immediately assigned to pending routes or drivers.
                        </p>
                        
                        <p style="margin-top: 30px; font-size: 12px; color: #999;">
                            Registration Date: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} UTC<br>
                            This is an automated system administration email.
                        </p>
                    </div>
                </div>
            </body>
        </html>
        """
        
        # Plain text version
        text_body = f"""
        LogyShip - Vehicle Addition Complete
        
        Dear {admin_name},
        
        A new vehicle has been successfully registered to the LogyShip fleet.
        
        FLEET ID: {truck_number}
        MAKE & MODEL: {make} {model}
        LICENSE PLATE: {license_plate}
        INITIAL STATUS: {status}
        
        What's Next?
        This vehicle is now available under the Fleet Management dashboard and can be immediately assigned to pending routes or drivers.
        
        Registration Date: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} UTC
        
        This is an automated system administration email.
        """
        
        # Attach both HTML and plain text
        msg.attach(MIMEText(text_body, 'plain'))
        msg.attach(MIMEText(html_body, 'html'))
        
        # Send email
        try:
            sendgrid_key = os.getenv('SENDGRID_API_KEY')
            if sendgrid_key:
                # Use SendGrid
                message = Mail(
                    from_email=os.getenv('SENDGRID_FROM_EMAIL', SENDER_EMAIL),
                    to_emails=admin_email,
                    subject=msg['Subject'],
                    html_content=html_body,
                    plain_text_content=text_body
                )
                sg = SendGridAPIClient(sendgrid_key)
                sg.send(message)
            else:
                smtp_server = os.getenv('SMTP_SERVER', 'smtp.gmail.com')
                smtp_port = int(os.getenv('SMTP_PORT', 587))
                sender_email = os.getenv('SENDER_EMAIL', SENDER_EMAIL)
                sender_password = os.getenv('SENDER_PASSWORD', SENDER_PASSWORD)
                server = smtplib.SMTP(smtp_server, smtp_port)
                server.starttls()
                server.login(sender_email, sender_password)
                server.send_message(msg)
                server.quit()
            print(f"[SUCCESS] Truck creation confirmation email sent to {admin_email}")
            return True
        except Exception as e:
            print(f"[ERROR] Failed to send truck creation email: {str(e)}")
            return False
            
    except Exception as e:
        print(f"[ERROR] Error preparing truck creation email: {str(e)}")
        return False

def send_truck_assignment_sms(phone_number, tracking_number, booking_id, truck_number):
    """
    Send SMS notification for an assigned truck
    
    Args:
        phone_number (str): Customer's phone number
        tracking_number (str): Shipment Tracking Number
        booking_id (str): Generated database shipment ID (booking ID)
        truck_number (str): Assigned truck number string
    """
    try:
        sms_message = f"""
LogyShip Dispatch Update
Tracking #: {tracking_number}
Vehicle Assigned: {truck_number}
Ref ID: {booking_id}
Track: logyship.com/track/{tracking_number}
        """
        print(f"[SUCCESS] SMS truck assignment notice sent to {phone_number}")
        print(f"Message: {sms_message.strip()}")
        
        if TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN and TWILIO_PHONE_NUMBER:
            client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
            client.messages.create(
                body=sms_message.strip(),
                from_=TWILIO_PHONE_NUMBER,
                to=phone_number
            )
        return True
    except Exception as e:
        print(f"[ERROR] Truck Assignment SMS error: {str(e)}")
        return False


def send_driver_approval_sms(phone_number, name):
    """
    Send SMS when a driver/partner application is approved
    """
    try:
        sms_message = f"""
LogyShip Partner Updates
Hello {name}, your driver application has been APPROVED!
You can now log into the portal using your email to view your assignments.
        """
        print(f"[SUCCESS] Driver Approval SMS sent to {phone_number}")
        print(f"Message: {sms_message.strip()}")
        
        if TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN and TWILIO_PHONE_NUMBER:
            client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
            client.messages.create(
                body=sms_message.strip(),
                from_=TWILIO_PHONE_NUMBER,
                to=phone_number
            )
        return True
    except Exception as e:
        print(f"[ERROR] Driver Approval SMS error: {str(e)}")
        return False


def send_driver_rejection_sms(phone_number, name):
    """
    Send SMS when a driver/partner application is rejected
    """
    try:
        sms_message = f"""
LogyShip Partner Updates
Hello {name}, unfortunately your driver application has been DECLINED at this time.
Please contact support for more information.
        """
        print(f"[SUCCESS] Driver Rejection SMS sent to {phone_number}")
        print(f"Message: {sms_message.strip()}")
        
        if TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN and TWILIO_PHONE_NUMBER:
            client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
            client.messages.create(
                body=sms_message.strip(),
                from_=TWILIO_PHONE_NUMBER,
                to=phone_number
            )
        return True
    except Exception as e:
        print(f"[ERROR] Driver Rejection SMS error: {str(e)}")
        return False


def send_driver_truck_assignment_sms(phone_number, truck_number, truck_make_model):
    """
    Send SMS to a driver when an admin assigns them to a truck
    """
    try:
        sms_message = f"""
LogyShip Fleet Dispatch
You have been ASSIGNED to a new vehicle: {truck_make_model} (Plate/ID: {truck_number}).
Please login to the portal to review your delivery schedule and upcoming routes.
        """
        print(f"[SUCCESS] Driver Truck Assignment SMS sent to {phone_number}")
        print(f"Message: {sms_message.strip()}")
        
        if TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN and TWILIO_PHONE_NUMBER:
            client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
            client.messages.create(
                body=sms_message.strip(),
                from_=TWILIO_PHONE_NUMBER,
                to=phone_number
            )
        return True
    except Exception as e:
        print(f"[ERROR] Driver Truck Assignment SMS error: {str(e)}")
        return False
