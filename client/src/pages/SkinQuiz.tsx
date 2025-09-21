import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { ArrowLeft, ArrowRight, CheckCircle, Brain, Sparkles } from 'lucide-react';
import { useLocation } from 'wouter';

interface SkinQuiz {
  id: string;
  title: string;
  description: string;
  type: string;
  maxRewardPoints: number;
  validFrom: string;
  validUntil: string;
  isActive: boolean;
}

interface SkinQuizQuestion {
  id: string;
  quizId: string;
  questionText: string;
  questionType: 'single_choice' | 'multiple_choice' | 'text';
  options: string[];
  displayOrder: number;
  category: string;
  isRequired: boolean;
}

interface QuizResponse {
  questionId: string;
  response: string;
  responseText?: string;
}

interface QuizResult {
  id: string;
  profileChanges: any;
  confidenceScore: number;
  pointsAwarded: number;
  resultSummary: {
    title: string;
    description: string;
    highlights: string[];
  };
}

export default function SkinQuiz() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [responses, setResponses] = useState<QuizResponse[]>([]);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [isComplete, setIsComplete] = useState(false);

  // Fetch active quiz
  const { data: activeQuiz, isLoading: quizLoading, error: quizError } = useQuery<SkinQuiz>({
    queryKey: ['/api/skin-quiz/active'],
    retry: false,
  });

  // Fetch quiz questions
  const { data: questions, isLoading: questionsLoading } = useQuery<SkinQuizQuestion[]>({
    queryKey: [`/api/skin-quiz/${activeQuiz?.id}/questions`],
    enabled: !!activeQuiz?.id,
    retry: false,
  });

  // Check if user already completed this quiz
  const { data: quizStatus } = useQuery<{ hasCompleted: boolean; lastResponse?: any }>({
    queryKey: [`/api/skin-quiz/${activeQuiz?.id}/status`],
    enabled: !!activeQuiz?.id,
    retry: false,
  });

  // Submit quiz mutation
  const submitQuizMutation = useMutation({
    mutationFn: async (responses: QuizResponse[]) => {
      const response = await apiRequest('POST', `/api/skin-quiz/${activeQuiz!.id}/submit`, {
        responses
      });
      return response.json();
    },
    onSuccess: (data) => {
      setQuizResult(data.result);
      setIsComplete(true);
      toast({
        title: "퀴즈 완료!",
        description: `${data.pointsAwarded}점을 획득했습니다! 🎉`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/gamification/status'] });
    },
    onError: (error: any) => {
      let title = "제출 실패";
      let description = "퀴즈 제출 중 오류가 발생했습니다.";
      
      if (error.message) {
        if (error.message.includes('이미 가입') || error.message.includes('already') || error.message.includes('duplicate')) {
          title = "이미 참여하신 퀴즈입니다";
          description = "이전에 이미 참여하신 퀴즈입니다. 다른 퀴즈를 찾아보세요! 🎯";
        } else if (error.message.includes('네트워크') || error.message.includes('Network') || error.message.includes('Failed to fetch')) {
          title = "네트워크 연결 오류";
          description = "잠시 네트워크 연결이 불안정합니다. 몇 초 후에 다시 시도해주세요.";
        } else {
          description = error.message;
        }
      }
      
      toast({
        title,
        description,
        variant: "destructive",
      });
    },
  });

  const currentQuestion = questions?.[currentQuestionIndex];
  const progress = questions ? ((currentQuestionIndex + 1) / questions.length) * 100 : 0;

  const handleResponseChange = (questionId: string, response: string, isMultiple = false) => {
    setResponses(prev => {
      const existing = prev.find(r => r.questionId === questionId);
      
      if (isMultiple) {
        // Handle multiple choice
        if (existing) {
          const currentResponses = existing.response.split(',').filter(Boolean);
          const updatedResponses = currentResponses.includes(response)
            ? currentResponses.filter(r => r !== response)
            : [...currentResponses, response];
          
          return prev.map(r => 
            r.questionId === questionId 
              ? { ...r, response: updatedResponses.join(',') }
              : r
          );
        } else {
          return [...prev, { questionId, response }];
        }
      } else {
        // Handle single choice
        if (existing) {
          return prev.map(r => 
            r.questionId === questionId ? { ...r, response } : r
          );
        } else {
          return [...prev, { questionId, response }];
        }
      }
    });
  };

  const getCurrentResponse = (questionId: string) => {
    return responses.find(r => r.questionId === questionId)?.response || '';
  };

  const isCurrentQuestionAnswered = () => {
    if (!currentQuestion) return false;
    const response = getCurrentResponse(currentQuestion.id);
    return currentQuestion.isRequired ? response.length > 0 : true;
  };

  const handleNext = () => {
    if (questions && currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      // Submit quiz
      submitQuizMutation.mutate(responses);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleBackToDashboard = () => {
    setLocation('/app');
  };

  // Loading state
  if (quizLoading || questionsLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-3/4 mb-4"></div>
            <div className="h-32 bg-gray-200 rounded mb-6"></div>
            <div className="space-y-3">
              <div className="h-4 bg-gray-200 rounded w-full"></div>
              <div className="h-4 bg-gray-200 rounded w-5/6"></div>
              <div className="h-4 bg-gray-200 rounded w-4/6"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (quizError || !activeQuiz) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <Card>
            <CardHeader>
              <CardTitle>퀴즈를 찾을 수 없습니다</CardTitle>
              <CardDescription>
                현재 진행 중인 스킨 퀴즈가 없습니다. 나중에 다시 시도해주세요.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={handleBackToDashboard} data-testid="button-back-dashboard">
                <ArrowLeft className="w-4 h-4 mr-2" />
                대시보드로 돌아가기
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Quiz already completed state
  if (quizStatus?.hasCompleted && !isComplete) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="w-6 h-6 text-green-500" />
                이미 완료된 퀴즈입니다
              </CardTitle>
              <CardDescription>
                이번 달 스킨 퀴즈를 이미 완료하셨습니다. 다음 달을 기다려주세요!
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={handleBackToDashboard} data-testid="button-back-dashboard">
                <ArrowLeft className="w-4 h-4 mr-2" />
                대시보드로 돌아가기
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Quiz completion result state
  if (isComplete && quizResult) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <Sparkles className="w-8 h-8 text-green-600" />
              </div>
              <CardTitle className="text-2xl">{quizResult.resultSummary.title}</CardTitle>
              <CardDescription className="text-lg">
                {quizResult.resultSummary.description}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-blue-50 p-4 rounded-lg">
                <h3 className="font-semibold text-blue-900 mb-2">분석 결과 하이라이트</h3>
                <ul className="space-y-1">
                  {quizResult.resultSummary.highlights.map((highlight, index) => (
                    <li key={index} className="flex items-center gap-2 text-blue-800">
                      <CheckCircle className="w-4 h-4" />
                      {highlight}
                    </li>
                  ))}
                </ul>
              </div>
              
              <div className="bg-yellow-50 p-4 rounded-lg">
                <h3 className="font-semibold text-yellow-900 mb-2">획득한 리워드</h3>
                <p className="text-yellow-800">
                  🎉 <strong>{quizResult.pointsAwarded}점</strong>을 획득했습니다!
                </p>
                <p className="text-sm text-yellow-700 mt-1">
                  분석 신뢰도: {quizResult.confidenceScore}%
                </p>
              </div>

              <Button onClick={handleBackToDashboard} className="w-full" data-testid="button-back-dashboard">
                <ArrowLeft className="w-4 h-4 mr-2" />
                대시보드로 돌아가기
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Main quiz interface
  if (!questions || questions.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <Card>
            <CardHeader>
              <CardTitle>퀴즈 문제를 불러올 수 없습니다</CardTitle>
              <CardDescription>
                잠시 후 다시 시도해주세요.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Quiz Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleBackToDashboard}
              data-testid="button-back"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold" data-testid="text-quiz-title">{activeQuiz.title}</h1>
              <p className="text-muted-foreground" data-testid="text-quiz-description">{activeQuiz.description}</p>
            </div>
          </div>
          
          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>질문 {currentQuestionIndex + 1} / {questions.length}</span>
              <span>{Math.round(progress)}% 완료</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        </div>

        {/* Current Question */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-blue-500" />
              {currentQuestion?.questionText}
              {currentQuestion?.isRequired && <span className="text-red-500">*</span>}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {currentQuestion?.questionType === 'single_choice' && (
              <RadioGroup
                value={getCurrentResponse(currentQuestion.id)}
                onValueChange={(value) => handleResponseChange(currentQuestion.id, value)}
              >
                {currentQuestion.options.map((option, index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <RadioGroupItem 
                      value={option} 
                      id={`option-${index}`} 
                      data-testid={`radio-option-${index}`}
                    />
                    <Label htmlFor={`option-${index}`} className="cursor-pointer">
                      {option}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            )}

            {currentQuestion?.questionType === 'multiple_choice' && (
              <div className="space-y-3">
                {currentQuestion.options.map((option, index) => {
                  const currentResponses = getCurrentResponse(currentQuestion.id).split(',').filter(Boolean);
                  const isChecked = currentResponses.includes(option);
                  
                  return (
                    <div key={index} className="flex items-center space-x-2">
                      <Checkbox
                        id={`option-${index}`}
                        checked={isChecked}
                        onCheckedChange={() => handleResponseChange(currentQuestion.id, option, true)}
                        data-testid={`checkbox-option-${index}`}
                      />
                      <Label htmlFor={`option-${index}`} className="cursor-pointer">
                        {option}
                      </Label>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Navigation Buttons */}
        <div className="flex justify-between">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={currentQuestionIndex === 0}
            data-testid="button-previous"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            이전
          </Button>
          
          <Button
            onClick={handleNext}
            disabled={!isCurrentQuestionAnswered() || submitQuizMutation.isPending}
            data-testid="button-next"
          >
            {currentQuestionIndex === questions.length - 1 ? (
              submitQuizMutation.isPending ? (
                "제출 중..."
              ) : (
                "완료"
              )
            ) : (
              <>
                다음
                <ArrowRight className="w-4 h-4 ml-2" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}