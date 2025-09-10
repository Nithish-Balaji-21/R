import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
// TODO: Update to use new MongoDB API instead of Supabase
// import { supabase } from "@/integrations/supabase/client";
import { apiClient } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  PhoneCall, 
  MessageSquare, 
  Languages, 
  Play,
  Pause,
  RotateCcw,
  CheckCircle,
  AlertTriangle,
  Settings,
  Headphones,
  Users,
  BarChart3,
  Clock,
  Calendar,
  MapPin,
  Package,
  HelpCircle,
  Shield,
  Activity
} from "lucide-react";

interface VoiceInteraction {
  id: string;
  user_id: string;
  interaction_type: 'slot_booking' | 'status_inquiry' | 'complaint' | 'support';
  language: string;
  input_text: string;
  response_text: string;
  audio_duration: number;
  success: boolean;
  created_at: string;
}

interface LanguageConfig {
  code: string;
  name: string;
  nativeName: string;
  ttsVoice: string;
  enabled: boolean;
  dialects: string[];
}

interface VoiceCommand {
  id: string;
  command: string;
  language: string;
  intent: string;
  confidence: number;
  response: string;
}

export const VoiceAssistant_Complete = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  // State management
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState('en');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [transcript, setTranscript] = useState('');
  const [response, setResponse] = useState('');
  const [confidence, setConfidence] = useState(0);
  
  // Voice interactions data
  const [voiceInteractions, setVoiceInteractions] = useState<VoiceInteraction[]>([]);
  const [recentCommands, setRecentCommands] = useState<VoiceCommand[]>([]);
  
  // IVR simulation state
  const [ivrActive, setIvrActive] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [phoneNumber, setPhoneNumber] = useState('');
  
  // Supported languages configuration
  const [supportedLanguages] = useState<LanguageConfig[]>([
    {
      code: 'en',
      name: 'English',
      nativeName: 'English',
      ttsVoice: 'en-US',
      enabled: true,
      dialects: ['en-US', 'en-IN']
    },
    {
      code: 'hi',
      name: 'Hindi',
      nativeName: 'हिन्दी',
      ttsVoice: 'hi-IN',
      enabled: true,
      dialects: ['hi-IN']
    },
    {
      code: 'ta',
      name: 'Tamil',
      nativeName: 'தமிழ்',
      ttsVoice: 'ta-IN',
      enabled: true,
      dialects: ['ta-IN']
    },
    {
      code: 'te',
      name: 'Telugu',
      nativeName: 'తెలుగు',
      ttsVoice: 'te-IN',
      enabled: true,
      dialects: ['te-IN']
    },
    {
      code: 'bn',
      name: 'Bengali',
      nativeName: 'বাংলা',
      ttsVoice: 'bn-IN',
      enabled: true,
      dialects: ['bn-IN']
    }
  ]);

  // Voice command templates by language
  const [commandTemplates] = useState<Record<string, any>>({
    en: {
      greetings: [
        "Hello, welcome to Smart Ration 360",
        "Good morning, how can I help you today?",
        "Welcome! I'm your virtual assistant for ration services"
      ],
      slot_booking: [
        "I can help you book a slot. What date would you prefer?",
        "Let me check available slots for you",
        "Your slot has been booked successfully"
      ],
      status_inquiry: [
        "Let me check your ration card status",
        "Your current quota is available",
        "The distribution center is currently open"
      ],
      help: [
        "I can help you with slot booking, status checks, and complaints",
        "Say 'book slot' to reserve your time",
        "Say 'check status' to see your quota"
      ]
    },
    hi: {
      greetings: [
        "नमस्ते, स्मार्ट राशन 360 में आपका स्वागत है",
        "सुप्रभात, आज मैं आपकी कैसे सहायता कर सकता हूं?",
        "स्वागत! मैं राशन सेवाओं के लिए आपका वर्चुअल सहायक हूं"
      ],
      slot_booking: [
        "मैं आपको स्लॉट बुक करने में मदद कर सकता हूं। आप कौन सी तारीख पसंद करेंगे?",
        "मैं आपके लिए उपलब्ध स्लॉट देखता हूं",
        "आपका स्लॉट सफलतापूर्वक बुक हो गया है"
      ],
      status_inquiry: [
        "मैं आपके राशन कार्ड की स्थिति देखता हूं",
        "आपका वर्तमान कोटा उपलब्ध है",
        "वितरण केंद्र वर्तमान में खुला है"
      ]
    },
    ta: {
      greetings: [
        "வணக்கம், ஸ்மார்ட் ரேஷன் 360க்கு வரவேற்கிறோம்",
        "காலை வணக்கம், இன்று நான் உங்களுக்கு எப்படி உதவ முடியும்?",
        "வரவேற்கிறோம்! நான் ரேஷன் சேவைகளுக்கான உங்கள் மெய்நிகர் உதவியாளர்"
      ]
    }
  });

  // Web Speech API setup
  useEffect(() => {
    if ('speechRecognition' in window || 'webkitSpeechRecognition' in window) {
      setupSpeechRecognition();
    }
    
    fetchVoiceInteractions();
    setupVoiceSubscriptions();
  }, [user]);

  const setupSpeechRecognition = () => {
    const SpeechRecognition = (window as any).speechRecognition || (window as any).webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = supportedLanguages.find(l => l.code === currentLanguage)?.dialects[0] || 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
        toast({
          title: "🎤 Listening...",
          description: `Ready to receive commands in ${supportedLanguages.find(l => l.code === currentLanguage)?.name}`,
        });
      };

      recognition.onresult = (event: any) => {
        const current = event.resultIndex;
        const transcriptResult = event.results[current][0].transcript;
        const confidenceScore = event.results[current][0].confidence;
        
        setTranscript(transcriptResult);
        setConfidence(confidenceScore);
        
        if (event.results[current].isFinal) {
          processVoiceCommand(transcriptResult, confidenceScore);
        }
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        toast({
          title: "Voice Recognition Error",
          description: "Please try again or check microphone permissions",
          variant: "destructive"
        });
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      // Store recognition instance for use in component
      (window as any).voiceRecognition = recognition;
    }
  };

  const fetchVoiceInteractions = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('voice_interactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setVoiceInteractions(data || []);
    } catch (error) {
      console.error('Error fetching voice interactions:', error);
    }
  };

  const setupVoiceSubscriptions = () => {
    if (!user) return;

    const channel = supabase
      .channel('voice_interactions')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'voice_interactions',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          setVoiceInteractions(prev => [payload.new as VoiceInteraction, ...prev.slice(0, 49)]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const startListening = () => {
    if ((window as any).voiceRecognition && voiceEnabled) {
      setTranscript('');
      setResponse('');
      (window as any).voiceRecognition.start();
    } else {
      toast({
        title: "Voice Recognition Unavailable",
        description: "Please enable voice features or use a supported browser",
        variant: "destructive"
      });
    }
  };

  const stopListening = () => {
    if ((window as any).voiceRecognition) {
      (window as any).voiceRecognition.stop();
    }
    setIsListening(false);
  };

  const processVoiceCommand = async (command: string, confidenceScore: number) => {
    try {
      // Determine intent based on command
      const intent = determineIntent(command.toLowerCase(), currentLanguage);
      const responseText = generateResponse(intent, currentLanguage);
      
      // Store interaction in database
      const { error } = await supabase
        .from('voice_interactions')
        .insert({
          user_id: user?.id,
          interaction_type: intent,
          language: currentLanguage,
          input_text: command,
          response_text: responseText,
          audio_duration: 0, // Would be calculated from actual audio
          success: confidenceScore > 0.7
        });

      if (error) throw error;

      setResponse(responseText);
      
      // Speak the response
      if (voiceEnabled) {
        speakText(responseText, currentLanguage);
      }

      // Add to recent commands
      const newCommand: VoiceCommand = {
        id: Date.now().toString(),
        command,
        language: currentLanguage,
        intent,
        confidence: confidenceScore,
        response: responseText
      };
      setRecentCommands(prev => [newCommand, ...prev.slice(0, 9)]);

      // Execute action based on intent
      await executeVoiceAction(intent, command);

    } catch (error: any) {
      console.error('Error processing voice command:', error);
      toast({
        title: "Command Processing Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const determineIntent = (command: string, language: string): string => {
    const intentKeywords = {
      slot_booking: {
        en: ['book', 'slot', 'appointment', 'reserve', 'schedule'],
        hi: ['बुक', 'स्लॉट', 'समय', 'आरक्षण'],
        ta: ['புக்', 'ஸ்லாட்', 'நேரம்'],
        te: ['బుక్', 'స్లాట్', 'సమయం'],
        bn: ['বুক', 'স্লট', 'সময়']
      },
      status_inquiry: {
        en: ['status', 'check', 'quota', 'balance', 'available'],
        hi: ['स्थिति', 'जांच', 'कोटा', 'बैलेंस'],
        ta: ['நிலை', 'சோதனை', 'கோட்டா'],
        te: ['స్థితి', 'తనిఖీ', 'కోటా'],
        bn: ['অবস্থা', 'চেক', 'কোটা']
      },
      complaint: {
        en: ['complaint', 'problem', 'issue', 'wrong', 'error'],
        hi: ['शिकायत', 'समस्या', 'गलत'],
        ta: ['புகார்', 'பிரச்சனை'],
        te: ['ఫిర్యాదు', 'సమస్య'],
        bn: ['অভিযোগ', 'সমস্যা']
      },
      support: {
        en: ['help', 'support', 'assist', 'guide'],
        hi: ['मदद', 'सहायता', 'गाइड'],
        ta: ['உதவி', 'ஆதரவு'],
        te: ['సహాయం', 'మార్గదర్శనం'],
        bn: ['সাহায্য', 'সহায়তা']
      }
    };

    // Check each intent
    for (const [intent, langKeywords] of Object.entries(intentKeywords)) {
      const keywords = langKeywords[language as keyof typeof langKeywords] || langKeywords.en;
      if (keywords.some(keyword => command.includes(keyword))) {
        return intent;
      }
    }

    return 'support'; // Default to support
  };

  const generateResponse = (intent: string, language: string): string => {
    const templates = commandTemplates[language] || commandTemplates.en;
    
    switch (intent) {
      case 'slot_booking':
        return templates.slot_booking?.[0] || "I can help you book a slot. What date would you prefer?";
      case 'status_inquiry':
        return templates.status_inquiry?.[0] || "Let me check your status for you.";
      case 'complaint':
        return "I understand your concern. Let me register your complaint and connect you with support.";
      case 'support':
      default:
        return templates.help?.[0] || "I'm here to help. What would you like to do today?";
    }
  };

  const speakText = (text: string, language: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      const langConfig = supportedLanguages.find(l => l.code === language);
      
      utterance.lang = langConfig?.dialects[0] || 'en-US';
      utterance.rate = 0.9;
      utterance.pitch = 1;
      
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      
      speechSynthesis.speak(utterance);
    }
  };

  const executeVoiceAction = async (intent: string, command: string) => {
    switch (intent) {
      case 'slot_booking':
        // This would integrate with the slot booking system
        toast({
          title: "🗓️ Slot Booking",
          description: "Voice-guided slot booking initiated",
        });
        break;
      case 'status_inquiry':
        // Check user status
        toast({
          title: "📊 Status Check",
          description: "Retrieving your current status...",
        });
        break;
      case 'complaint':
        // Register complaint
        toast({
          title: "📝 Complaint Registered",
          description: "Your complaint has been recorded and forwarded to support",
        });
        break;
    }
  };

  const simulateIVRCall = () => {
    setIvrActive(true);
    setCurrentStep(0);
    
    const ivrSteps = [
      {
        message: "Welcome to Smart Ration 360. Press 1 for slot booking, 2 for status inquiry, 3 for complaints, or 0 for operator.",
        options: ['1', '2', '3', '0']
      },
      {
        message: "Please enter your ration card number followed by the hash key.",
        options: ['#']
      },
      {
        message: "Thank you. Your request is being processed. You will receive an SMS confirmation shortly.",
        options: []
      }
    ];

    // Simulate IVR progression
    const progressIVR = (step: number) => {
      if (step < ivrSteps.length) {
        setTimeout(() => {
          speakText(ivrSteps[step].message, 'en');
          setCurrentStep(step + 1);
          if (step < ivrSteps.length - 1) {
            progressIVR(step + 1);
          } else {
            setIvrActive(false);
          }
        }, 3000);
      }
    };

    progressIVR(0);
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">🔊 Voice Assistant & IVR System</h1>
          <p className="text-muted-foreground">
            Multi-language voice interface for smart ration services
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Badge variant={voiceEnabled ? 'default' : 'secondary'} className="text-lg px-4 py-2">
            <Mic className="h-4 w-4 mr-2" />
            Voice {voiceEnabled ? 'Enabled' : 'Disabled'}
          </Badge>
          <Badge variant="outline" className="text-lg px-4 py-2">
            <Languages className="h-4 w-4 mr-2" />
            {supportedLanguages.find(l => l.code === currentLanguage)?.nativeName}
          </Badge>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Voice Interactions</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{voiceInteractions.length}</div>
            <p className="text-xs text-muted-foreground">Total interactions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {voiceInteractions.length > 0 
                ? Math.round((voiceInteractions.filter(v => v.success).length / voiceInteractions.length) * 100)
                : 0}%
            </div>
            <p className="text-xs text-muted-foreground">Recognition accuracy</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Languages</CardTitle>
            <Languages className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{supportedLanguages.filter(l => l.enabled).length}</div>
            <p className="text-xs text-muted-foreground">Supported languages</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Duration</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {voiceInteractions.length > 0
                ? Math.round(voiceInteractions.reduce((sum, v) => sum + v.audio_duration, 0) / voiceInteractions.length)
                : 0}s
            </div>
            <p className="text-xs text-muted-foreground">Per interaction</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Interface */}
      <Tabs defaultValue="voice-interface" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="voice-interface">🎤 Voice Interface</TabsTrigger>
          <TabsTrigger value="ivr-system">📞 IVR System</TabsTrigger>
          <TabsTrigger value="language-config">🌐 Languages</TabsTrigger>
          <TabsTrigger value="analytics">📊 Analytics</TabsTrigger>
          <TabsTrigger value="settings">⚙️ Settings</TabsTrigger>
        </TabsList>

        {/* Voice Interface Tab */}
        <TabsContent value="voice-interface" className="space-y-6">
          <div className="grid gap-6">
            {/* Main Voice Control */}
            <Card>
              <CardHeader>
                <CardTitle>🎤 Voice Assistant Interface</CardTitle>
                <CardDescription>
                  Speak naturally in your preferred language for assistance
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Language Selection */}
                <div className="flex items-center gap-4">
                  <Label>Language:</Label>
                  <Select value={currentLanguage} onValueChange={setCurrentLanguage}>
                    <SelectTrigger className="w-48">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {supportedLanguages.filter(l => l.enabled).map((lang) => (
                        <SelectItem key={lang.code} value={lang.code}>
                          {lang.nativeName} ({lang.name})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Voice Controls */}
                <div className="flex items-center justify-center gap-4">
                  <Button
                    size="lg"
                    onClick={isListening ? stopListening : startListening}
                    disabled={!voiceEnabled}
                    className={`${isListening ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'} text-white px-8 py-4`}
                  >
                    {isListening ? (
                      <>
                        <MicOff className="mr-2 h-6 w-6" />
                        Stop Listening
                      </>
                    ) : (
                      <>
                        <Mic className="mr-2 h-6 w-6" />
                        Start Voice Assistant
                      </>
                    )}
                  </Button>

                  <Button
                    size="lg"
                    variant="outline"
                    onClick={isSpeaking ? stopSpeaking : () => speakText(response || "Voice assistant is ready to help you", currentLanguage)}
                    disabled={!voiceEnabled}
                  >
                    {isSpeaking ? (
                      <>
                        <VolumeX className="mr-2 h-5 w-5" />
                        Stop Speaking
                      </>
                    ) : (
                      <>
                        <Volume2 className="mr-2 h-5 w-5" />
                        Test Speech
                      </>
                    )}
                  </Button>
                </div>

                {/* Transcript Display */}
                {(transcript || response) && (
                  <div className="space-y-4">
                    {transcript && (
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <Mic className="h-4 w-4 text-blue-600" />
                          <span className="font-medium text-blue-600">You said:</span>
                          <Badge variant="outline">{(confidence * 100).toFixed(0)}% confidence</Badge>
                        </div>
                        <p className="text-blue-800">{transcript}</p>
                      </div>
                    )}

                    {response && (
                      <div className="bg-green-50 p-4 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <Volume2 className="h-4 w-4 text-green-600" />
                          <span className="font-medium text-green-600">Assistant response:</span>
                        </div>
                        <p className="text-green-800">{response}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Quick Commands */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="p-4 cursor-pointer hover:bg-gray-50" onClick={() => processVoiceCommand("book slot", 1.0)}>
                    <div className="text-center">
                      <Calendar className="h-8 w-8 mx-auto mb-2 text-blue-600" />
                      <div className="font-medium">Book Slot</div>
                      <div className="text-sm text-muted-foreground">Reserve your time</div>
                    </div>
                  </Card>
                  
                  <Card className="p-4 cursor-pointer hover:bg-gray-50" onClick={() => processVoiceCommand("check status", 1.0)}>
                    <div className="text-center">
                      <Activity className="h-8 w-8 mx-auto mb-2 text-green-600" />
                      <div className="font-medium">Check Status</div>
                      <div className="text-sm text-muted-foreground">View your quota</div>
                    </div>
                  </Card>
                  
                  <Card className="p-4 cursor-pointer hover:bg-gray-50" onClick={() => processVoiceCommand("help me", 1.0)}>
                    <div className="text-center">
                      <HelpCircle className="h-8 w-8 mx-auto mb-2 text-purple-600" />
                      <div className="font-medium">Get Help</div>
                      <div className="text-sm text-muted-foreground">Ask for assistance</div>
                    </div>
                  </Card>
                </div>
              </CardContent>
            </Card>

            {/* Recent Commands */}
            {recentCommands.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Recent Voice Commands</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {recentCommands.map((cmd) => (
                      <div key={cmd.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex-1">
                          <div className="font-medium">{cmd.command}</div>
                          <div className="text-sm text-muted-foreground">{cmd.response}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{cmd.language.toUpperCase()}</Badge>
                          <Badge variant={cmd.confidence > 0.8 ? 'default' : 'secondary'}>
                            {(cmd.confidence * 100).toFixed(0)}%
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* IVR System Tab */}
        <TabsContent value="ivr-system" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>📞 Interactive Voice Response (IVR)</CardTitle>
              <CardDescription>
                Automated phone system for users without smartphones
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* IVR Simulation */}
              <div className="text-center">
                <div className="bg-gray-100 p-8 rounded-lg mb-6">
                  <PhoneCall className="h-16 w-16 mx-auto mb-4 text-gray-600" />
                  <h3 className="text-lg font-semibold mb-2">IVR Call Simulation</h3>
                  <p className="text-muted-foreground mb-4">
                    Test the automated phone system experience
                  </p>
                  
                  <div className="space-y-4">
                    <div>
                      <Label>Phone Number (for testing)</Label>
                      <Input 
                        type="tel" 
                        placeholder="+91 98765 43210"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        className="max-w-xs mx-auto"
                      />
                    </div>
                    
                    <Button 
                      onClick={simulateIVRCall}
                      disabled={ivrActive || !phoneNumber}
                      className="w-full max-w-xs"
                    >
                      {ivrActive ? (
                        <>
                          <Activity className="mr-2 h-4 w-4 animate-spin" />
                          Call in Progress...
                        </>
                      ) : (
                        <>
                          <PhoneCall className="mr-2 h-4 w-4" />
                          Start IVR Call
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {/* IVR Flow Diagram */}
                <div className="text-left">
                  <h3 className="font-semibold mb-4">IVR Call Flow</h3>
                  <div className="space-y-4">
                    <Card className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold">1</div>
                        <div>
                          <div className="font-medium">Welcome Message</div>
                          <div className="text-sm text-muted-foreground">Multi-language greeting and menu options</div>
                        </div>
                      </div>
                    </Card>
                    
                    <Card className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center text-green-600 font-bold">2</div>
                        <div>
                          <div className="font-medium">Service Selection</div>
                          <div className="text-sm text-muted-foreground">
                            1: Slot Booking | 2: Status Check | 3: Complaints | 0: Operator
                          </div>
                        </div>
                      </div>
                    </Card>
                    
                    <Card className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-bold">3</div>
                        <div>
                          <div className="font-medium">Authentication</div>
                          <div className="text-sm text-muted-foreground">Ration card number verification</div>
                        </div>
                      </div>
                    </Card>
                    
                    <Card className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 font-bold">4</div>
                        <div>
                          <div className="font-medium">Service Processing</div>
                          <div className="text-sm text-muted-foreground">Complete requested action and confirm</div>
                        </div>
                      </div>
                    </Card>
                  </div>
                </div>
              </div>

              {/* IVR Statistics */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="p-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold">1,247</div>
                    <div className="text-sm text-muted-foreground">Total IVR Calls</div>
                    <div className="text-xs text-green-600 mt-1">This Month</div>
                  </div>
                </Card>
                
                <Card className="p-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold">89%</div>
                    <div className="text-sm text-muted-foreground">Call Completion Rate</div>
                    <div className="text-xs text-blue-600 mt-1">Above Target</div>
                  </div>
                </Card>
                
                <Card className="p-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold">2.3min</div>
                    <div className="text-sm text-muted-foreground">Avg Call Duration</div>
                    <div className="text-xs text-purple-600 mt-1">Efficient Service</div>
                  </div>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Language Configuration Tab */}
        <TabsContent value="language-config" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>🌐 Multi-Language Configuration</CardTitle>
              <CardDescription>
                Manage supported languages and voice settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Language List */}
              <div className="space-y-4">
                {supportedLanguages.map((lang) => (
                  <Card key={lang.code} className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="text-2xl">{lang.code === 'en' ? '🇺🇸' : lang.code === 'hi' ? '🇮🇳' : lang.code === 'ta' ? '🇮🇳' : lang.code === 'te' ? '🇮🇳' : '🇮🇳'}</div>
                        <div>
                          <div className="font-medium">{lang.name}</div>
                          <div className="text-sm text-muted-foreground">{lang.nativeName}</div>
                          <div className="text-xs text-muted-foreground">Dialects: {lang.dialects.join(', ')}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <Badge variant={lang.enabled ? 'default' : 'secondary'}>
                          {lang.enabled ? 'Enabled' : 'Disabled'}
                        </Badge>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => speakText(commandTemplates[lang.code]?.greetings?.[0] || "Hello, welcome to Smart Ration 360", lang.code)}
                        >
                          <Play className="h-3 w-3 mr-1" />
                          Test
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              {/* Voice Settings */}
              <Card className="p-6">
                <h3 className="font-semibold mb-4">Voice Settings</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>Voice Recognition</Label>
                      <Switch checked={voiceEnabled} onCheckedChange={setVoiceEnabled} />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label>Text-to-Speech</Label>
                      <Switch defaultChecked />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label>Background Listening</Label>
                      <Switch />
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <Label>Speech Rate</Label>
                      <div className="mt-2">
                        <input type="range" min="0.5" max="2" step="0.1" defaultValue="0.9" className="w-full" />
                      </div>
                    </div>
                    <div>
                      <Label>Voice Pitch</Label>
                      <div className="mt-2">
                        <input type="range" min="0.5" max="2" step="0.1" defaultValue="1" className="w-full" />
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>📊 Voice Analytics & Insights</CardTitle>
              <CardDescription>
                Analyze usage patterns and performance metrics
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Usage by Language */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-4">
                  <h4 className="font-semibold mb-3">Usage by Language</h4>
                  <div className="space-y-3">
                    {supportedLanguages.map((lang) => {
                      const usage = voiceInteractions.filter(v => v.language === lang.code).length;
                      const percentage = voiceInteractions.length > 0 ? (usage / voiceInteractions.length) * 100 : 0;
                      
                      return (
                        <div key={lang.code} className="flex items-center justify-between">
                          <span>{lang.name}</span>
                          <div className="flex items-center gap-2">
                            <Progress value={percentage} className="w-20" />
                            <span className="text-sm font-medium">{usage}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>

                <Card className="p-4">
                  <h4 className="font-semibold mb-3">Interaction Types</h4>
                  <div className="space-y-3">
                    {['slot_booking', 'status_inquiry', 'complaint', 'support'].map((type) => {
                      const count = voiceInteractions.filter(v => v.interaction_type === type).length;
                      const percentage = voiceInteractions.length > 0 ? (count / voiceInteractions.length) * 100 : 0;
                      
                      return (
                        <div key={type} className="flex items-center justify-between">
                          <span className="capitalize">{type.replace('_', ' ')}</span>
                          <div className="flex items-center gap-2">
                            <Progress value={percentage} className="w-20" />
                            <span className="text-sm font-medium">{count}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              </div>

              {/* Recent Interactions */}
              {voiceInteractions.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-4">Recent Voice Interactions</h4>
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {voiceInteractions.slice(0, 10).map((interaction) => (
                      <Card key={interaction.id} className="p-4">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="outline">{interaction.language.toUpperCase()}</Badge>
                              <Badge variant={interaction.success ? 'default' : 'destructive'}>
                                {interaction.success ? 'Success' : 'Failed'}
                              </Badge>
                            </div>
                            <div className="text-sm font-medium mb-1">"{interaction.input_text}"</div>
                            <div className="text-sm text-muted-foreground">{interaction.response_text}</div>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(interaction.created_at).toLocaleString()}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>⚙️ Voice System Settings</CardTitle>
              <CardDescription>
                Configure voice assistant and IVR system parameters
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* General Settings */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-4">
                  <h4 className="font-semibold mb-3">General Settings</h4>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>Enable Voice Assistant</Label>
                      <Switch checked={voiceEnabled} onCheckedChange={setVoiceEnabled} />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label>IVR System Active</Label>
                      <Switch defaultChecked />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label>Multi-language Support</Label>
                      <Switch defaultChecked />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label>Voice Analytics</Label>
                      <Switch defaultChecked />
                    </div>
                  </div>
                </Card>

                <Card className="p-4">
                  <h4 className="font-semibold mb-3">Recognition Settings</h4>
                  <div className="space-y-4">
                    <div>
                      <Label>Confidence Threshold</Label>
                      <div className="mt-2">
                        <input type="range" min="0.5" max="1" step="0.05" defaultValue="0.7" className="w-full" />
                        <div className="text-sm text-muted-foreground mt-1">Current: 70%</div>
                      </div>
                    </div>
                    <div>
                      <Label>Timeout Duration (seconds)</Label>
                      <Input type="number" defaultValue="5" />
                    </div>
                    <div>
                      <Label>Max Recording Length (seconds)</Label>
                      <Input type="number" defaultValue="30" />
                    </div>
                  </div>
                </Card>
              </div>

              {/* Advanced Settings */}
              <Card className="p-6">
                <h4 className="font-semibold mb-4">Advanced Configuration</h4>
                <div className="space-y-4">
                  <div>
                    <Label>Default Language</Label>
                    <Select value={currentLanguage} onValueChange={setCurrentLanguage}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {supportedLanguages.map((lang) => (
                          <SelectItem key={lang.code} value={lang.code}>
                            {lang.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label>IVR Phone Numbers</Label>
                    <Textarea 
                      placeholder="Enter phone numbers, one per line..."
                      defaultValue="+91-1800-XXX-XXXX&#10;+91-1800-YYY-YYYY"
                    />
                  </div>
                  
                  <div className="flex gap-4">
                    <Button className="flex-1">Save Settings</Button>
                    <Button variant="outline" className="flex-1">
                      <RotateCcw className="mr-2 h-4 w-4" />
                      Reset to Default
                    </Button>
                  </div>
                </div>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
