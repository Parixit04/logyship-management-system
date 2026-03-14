import { useEffect, useState } from 'react';
import { Mail, Phone, Calendar, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle2 } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import { inquiriesAPI } from '@/services/api';
import { toast } from 'sonner';

export default function InquiriesPage() {
    const [inquiries, setInquiries] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchInquiries = async () => {
        try {
            const res = await inquiriesAPI.getAll();
            setInquiries(res.inquiries);
        } catch (error) {
            toast.error('Failed to load inquiries');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchInquiries();
    }, []);

    const handleResolve = async (id: string | number) => {
        try {
            await inquiriesAPI.resolve(id);
            toast.success('Inquiry marked as resolved');
            fetchInquiries();
        } catch (error: any) {
            toast.error(error.message || 'Failed to resolve inquiry');
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen flex bg-background">
                <Sidebar />
                <div className="flex-1 flex flex-col items-center justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex bg-background">
            <Sidebar />
            <div className="flex-1 flex flex-col h-screen overflow-hidden">
                <Header />
                <main className="flex-1 p-6 overflow-auto">
                    <div className="max-w-7xl mx-auto space-y-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <h1 className="text-2xl font-bold">User Inquiries</h1>
                                <p className="text-muted-foreground">
                                    Manage "Coming Soon" forms and customer requests
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {inquiries.length === 0 ? (
                                <p className="text-muted-foreground">No inquiries found.</p>
                            ) : (
                                inquiries.map((inquiry) => (
                                    <Card key={inquiry.id} className="flex flex-col">
                                        <CardHeader>
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <CardTitle className="text-lg">{inquiry.name}</CardTitle>
                                                    <CardDescription>{inquiry.page_source}</CardDescription>
                                                </div>
                                                <Badge variant={inquiry.is_resolved ? 'outline' : 'default'} className={!inquiry.is_resolved ? "bg-logy-yellow hover:bg-logy-yellow" : ""}>
                                                    {inquiry.is_resolved ? 'Resolved' : 'Pending'}
                                                </Badge>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="flex-1 space-y-4">
                                            <div className="space-y-2 text-sm">
                                                <div className="flex items-center gap-2 text-muted-foreground">
                                                    <Mail className="w-4 h-4" />
                                                    <a href={`mailto:${inquiry.email}`} className="hover:text-primary transition-colors">{inquiry.email}</a>
                                                </div>
                                                {inquiry.phone && (
                                                    <div className="flex items-center gap-2 text-muted-foreground">
                                                        <Phone className="w-4 h-4" />
                                                        <a href={`tel:${inquiry.phone}`} className="hover:text-primary transition-colors">{inquiry.phone}</a>
                                                    </div>
                                                )}
                                                <div className="flex items-center gap-2 text-muted-foreground">
                                                    <Calendar className="w-4 h-4" />
                                                    <span>{new Date(inquiry.created_at).toLocaleDateString()}</span>
                                                </div>
                                            </div>
                                            <div className="p-3 bg-muted rounded-lg text-sm">
                                                <p className="font-medium mb-1">Message:</p>
                                                <p className="text-muted-foreground whitespace-pre-wrap">{inquiry.message}</p>
                                            </div>
                                        </CardContent>
                                        {!inquiry.is_resolved && (
                                            <CardFooter className="pt-0 pb-4 px-6 mt-auto">
                                                <Button 
                                                    className="w-full"
                                                    variant="default"
                                                    onClick={() => handleResolve(inquiry.id)}
                                                >
                                                    <CheckCircle2 className="w-4 h-4 mr-2" />
                                                    Mark as Resolved / Acknowledged
                                                </Button>
                                            </CardFooter>
                                        )}
                                    </Card>
                                ))
                            )}
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
