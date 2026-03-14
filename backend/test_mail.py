import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

def test_smtp():
    print("Testing SMTP connection...")
    try:
        server = smtplib.SMTP('smtp.gmail.com', 587)
        server.set_debuglevel(1)
        server.starttls()
        
        sender = 'gorom627@gmail.com'
        password = 'czii mzyz epsn ytal'
        receiver = 'gorom626@gmail.com'
        
        print(f"Logging in as {sender}...")
        server.login(sender, password)
        print("Login successful!")
        
        print(f"Sending test email to {receiver}...")
        msg = MIMEMultipart()
        msg['From'] = sender
        msg['To'] = receiver
        msg['Subject'] = 'LogyShip - Test Email Verification'
        msg.attach(MIMEText('This is an automated test email to verify that the LogyShip SMTP mailing service is correctly configured and working.', 'plain'))
        
        server.send_message(msg)
        print(f"Email successfully sent to {receiver}!")
        server.quit()
    except Exception as e:
        print(f"\nFailed to send email: {e}")

if __name__ == "__main__":
    test_smtp()
