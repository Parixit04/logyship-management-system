import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Send, Loader2, CheckCircle2 } from 'lucide-react';
import { inquiriesAPI } from '@/services/api';

export default function GenericPage({ title, description }: { title: string, description?: string }) {
    const [isLoading, setIsLoading] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        message: ''
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.name || !formData.email || !formData.message) {
            toast.error("Please fill required fields (Name, Email, Message)");
            return;
        }

        setIsLoading(true);
        try {
            await inquiriesAPI.create({
                page_source: title,
                ...formData
            });
            setIsSubmitted(true);
            toast.success("Thank you for your interest! We will get back to you soon.");
        } catch (error: any) {
            toast.error(error.message || "Something went wrong. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };
    return (
        <div className="min-h-screen bg-gray-50 selection:bg-logy-green selection:text-white flex flex-col">
            <Navigation />
            <main className="flex-1">
                <section className="bg-logy-navy text-white py-24 relative overflow-hidden">
                    <div className="absolute inset-0 opacity-20">
                        <div className="absolute grid grid-cols-12 gap-4 w-full h-full transform -skew-y-12 scale-150">
                            {Array.from({ length: 48 }).map((_, i) => (
                                <div key={i} className="h-full border-r border-white/20"></div>
                            ))}
                        </div>
                    </div>
                    <div className="max-w-7xl mx-auto px-4 relative z-10 text-center">
                        <h1 className="text-5xl md:text-6xl font-black mb-6 leading-tight">
                            {title}
                        </h1>
                        {description && (
                            <p className="text-xl text-logy-gray max-w-2xl mx-auto mb-10">
                                {description}
                            </p>
                        )}
                    </div>
                </section>
                <section className="py-20 bg-gray-50 flex justify-center px-4">
                    <div className="max-w-xl w-full bg-white p-8 md:p-10 rounded-2xl shadow-xl border border-gray-100 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl" />

                        {isSubmitted ? (
                            <div className="flex flex-col items-center justify-center py-12 text-center animate-in fade-in zoom-in-95">
                                <CheckCircle2 className="w-16 h-16 text-logy-green mb-6" />
                                <h3 className="text-2xl font-bold text-gray-900 mb-2">Request Received!</h3>
                                <p className="text-logy-gray">
                                    Thank you for expressing interest in {title}. Our team will review your inquiry and get back to you shortly.
                                </p>
                                <Button
                                    className="mt-8 gradient-primary"
                                    onClick={() => {
                                        setIsSubmitted(false);
                                        setFormData({ name: '', email: '', phone: '', message: '' });
                                    }}
                                >
                                    Submit Another Inquiry
                                </Button>
                            </div>
                        ) : (
                            <>
                                <div className="mb-8 text-center">
                                    <h2 className="text-3xl font-black text-gray-900 mb-3">{title}</h2>
                                    <p className="text-logy-gray font-medium mb-4">Register your interest to get early access and updates when this feature launches.</p>

                                    <div className="bg-primary/5 p-4 rounded-xl flex flex-col items-center gap-2 mt-4 text-sm border border-primary/10">
                                        <p className="font-semibold text-gray-900">Need immediate assistance?</p>
                                        <p className="text-gray-600">Email: <a href="mailto:logyship@gmail.com" className="text-primary hover:underline font-medium">logyship@gmail.com</a></p>
                                        <p className="text-gray-600">Phone: <a href="tel:+919876543210" className="text-primary hover:underline font-medium">+91 98765 43210</a></p>
                                    </div>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-5">
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700">Full Name *</label>
                                        <Input
                                            placeholder="John Doe"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            required
                                            className="h-12 bg-gray-50 border-gray-200 focus:bg-white transition-colors"
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        <div className="space-y-2">
                                            <label className="text-sm font-bold text-gray-700">Email Address *</label>
                                            <Input
                                                type="email"
                                                placeholder="john@company.com"
                                                value={formData.email}
                                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                                required
                                                className="h-12 bg-gray-50 border-gray-200 focus:bg-white transition-colors"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-bold text-gray-700">Phone Number</label>
                                            <Input
                                                type="tel"
                                                placeholder="+91 98765 43210"
                                                value={formData.phone}
                                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                                className="h-12 bg-gray-50 border-gray-200 focus:bg-white transition-colors"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700">Message / Requirements *</label>
                                        <textarea
                                            placeholder={`Please tell us how you plan to use ${title}...`}
                                            value={formData.message}
                                            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                                            required
                                            className="flex w-full rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 min-h-[120px] resize-y focus:bg-white transition-colors"
                                        />
                                    </div>

                                    <Button
                                        type="submit"
                                        className="w-full h-12 gradient-primary text-white font-bold text-lg mt-4 shadow-lg hover:shadow-xl transition-all"
                                        disabled={isLoading}
                                    >
                                        {isLoading ? (
                                            <>
                                                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                                Submitting...
                                            </>
                                        ) : (
                                            <>
                                                Get Started with {title}
                                                <Send className="w-5 h-5 ml-2" />
                                            </>
                                        )}
                                    </Button>
                                    <p className="text-center text-xs text-logy-gray mt-4">
                                        By submitting this form, you agree to our terms and conditions.
                                    </p>
                                </form>
                            </>
                        )}
                    </div>
                </section>
            </main>
            <Footer />
        </div>
    );
}
