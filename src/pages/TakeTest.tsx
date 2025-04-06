import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, ArrowLeft, Clock, UserCircle2, CalendarClock, Timer, Square, X, CheckSquare, HelpCircle, Search } from "lucide-react";
import { fetchTestQuestions, fetchTests } from "@/services/testService";
import { TestSchedule } from "@/types/test";
import { Question } from "@/components/TestQuestionForm";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import TestResultsSummary from "@/components/TestResultsSummary";
import RankSummary from "@/components/RankSummary";

type QuestionStatus = "not-visited" | "unanswered" | "answered" | "review" | "review-with-answer";

const TakeTest = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [test, setTest] = useState<TestSchedule | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(1);
  const [selectedOptions, setSelectedOptions] = useState<(string | null)[]>([]);
  const [questionStatus, setQuestionStatus] = useState<QuestionStatus[]>([]);
  const [counters, setCounters] = useState({
    "not-visited": 0,
    "unanswered": 0,
    "answered": 0,
    "review": 0,
    "review-with-answer": 0
  });
  const [timeRemaining, setTimeRemaining] = useState({ minutes: 174, seconds: 17 });
  const [timeTaken, setTimeTaken] = useState({ minutes: 0, seconds: 0 });
  const [isTestSubmitted, setIsTestSubmitted] = useState(false);
  const [testResults, setTestResults] = useState({
    score: 0,
    totalScore: 0,
    accuracy: 0,
    correctAnswers: 0,
    incorrectAnswers: 0,
    partiallyCorrectAnswers: 0,
    unattemptedQuestions: 0,
    batchRank: 3,
    batchTotal: 45,
    instituteRank: 17,
    instituteTotal: 230,
    percentile: 92
  });
  const [subject, setSubject] = useState("physics");

  // Get filtered questions based on selected subject
  const filteredQuestions = questions.length > 0
    ? questions.filter(q => q.subject === subject)
    : [];

  // Get current question based on filtered list
  const currentQuestionData = filteredQuestions.length > 0 && currentQuestion <= filteredQuestions.length
    ? filteredQuestions[currentQuestion - 1]
    : null;

  // Get the actual index of the current question in the full questions array
  const currentQuestionIndex = currentQuestionData
    ? questions.findIndex(q => q.id === currentQuestionData.id)
    : -1;
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Security measures
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        toast.warning('You are not allowed to switch tabs or minimize the window during the test.');
        enterFullscreen();
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
      return 'Are you sure you want to leave? Your progress will be lost.';
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
    };

    const handleCut = (e: ClipboardEvent) => {
      e.preventDefault();
    };

    const handlePaste = (e: ClipboardEvent) => {
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey && (e.key === 'w' || e.key === 'W' || e.key === 'r' || e.key === 'R')) ||
          (e.altKey && e.key === 'F4') ||
          e.key === 'F12' ||
          (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C'))) {
        e.preventDefault();
      }
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        enterFullscreen();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('cut', handleCut);
    document.addEventListener('paste', handlePaste);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    // Prevent console opening
    const devtools = function () {};
    devtools.toString = function () {
      toast.warning('Console opening is not allowed during the test.');
      return '';
    };
    console.log('%c ', devtools as any);

    // Enter fullscreen on load
    enterFullscreen();

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('cut', handleCut);
      document.removeEventListener('paste', handlePaste);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  function enterFullscreen() {
    const elem = document.documentElement;
    if (elem.requestFullscreen) {
      elem.requestFullscreen();
    } else if ((elem as any).mozRequestFullScreen) {
      (elem as any).mozRequestFullScreen();
    } else if ((elem as any).webkitRequestFullscreen) {
      (elem as any).webkitRequestFullscreen();
    } else if ((elem as any).msRequestFullscreen) {
      (elem as any).msRequestFullscreen();
    }
  }

  // Initialize test data
  useEffect(() => {
    const loadTest = async () => {
      if (!id) {
        setError("Test ID is missing");
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        // Try to fetch the test from the API
        try {
          // First, try to get the test from the fetchTests function
          const allTests = await fetchTests();
          const foundTest = allTests.find(test => test.id === id);

          if (foundTest) {
            setTest(foundTest);
          } else {
            // Fallback to a mock test if not found
            const mockTest: TestSchedule = {
              id,
              title: "JEE Mock Test - 1",
              instructor: "LAKSHYA",
              date: "2025/01/20",
              time: "02:00 PM - 05:00 PM",
              duration: "3 hours",
              status: "ONLINE",
              participants: ["Class 12 - Science"]
            };
            setTest(mockTest);
          }
        } catch (err) {
          console.error("Error fetching test:", err);
          // Fallback to a mock test
          const mockTest: TestSchedule = {
            id,
            title: "JEE Mock Test - 1",
            instructor: "LAKSHYA",
            date: "2025/01/20",
            time: "02:00 PM - 05:00 PM",
            duration: "3 hours",
            status: "ONLINE",
            participants: ["Class 12 - Science"]
          };
          setTest(mockTest);
        }

        // Try to fetch questions for the test
        let testQuestions: Question[] = [];
        let mockQuestions: Question[] = [];

        try {
          console.log(`Fetching questions for test ID: ${id}`);
          testQuestions = await fetchTestQuestions(id);

          // If no questions are returned, create mock questions
          if (!testQuestions || testQuestions.length === 0) {
            console.log("No questions found for test, using mock questions");
            mockQuestions = Array(25).fill(null).map((_, i) => ({
              id: `q-${i + 1}`,
              text: `This is question ${i + 1} about ${i % 3 === 0 ? 'Physics' : i % 3 === 1 ? 'Chemistry' : 'Mathematics'}`,
              subject: (i % 3 === 0 ? 'physics' : i % 3 === 1 ? 'chemistry' : 'mathematics') as 'physics' | 'chemistry' | 'mathematics',
              options: [
                { id: `q-${i + 1}-a`, text: `Option A for question ${i + 1}`, isCorrect: i % 4 === 0 },
                { id: `q-${i + 1}-b`, text: `Option B for question ${i + 1}`, isCorrect: i % 4 === 1 },
                { id: `q-${i + 1}-c`, text: `Option C for question ${i + 1}`, isCorrect: i % 4 === 2 },
                { id: `q-${i + 1}-d`, text: `Option D for question ${i + 1}`, isCorrect: i % 4 === 3 }
              ],
              marks: 4,
              negativeMarks: 1
            }));
            setQuestions(mockQuestions);
          } else {
            console.log("Found questions for test:", testQuestions.length);
            setQuestions(testQuestions);
          }
        } catch (error) {
          console.error("Error fetching test questions:", error);
          // Fallback to mock questions
          mockQuestions = Array(40).fill(null).map((_, i) => {
            // Determine subject based on index
            let subject: string;

            if (i % 3 === 0) {
              subject = 'physics';
            } else if (i % 3 === 1) {
              subject = 'chemistry';
            } else {
              subject = 'mathematics';
            }

            return {
              id: `q-${i + 1}`,
              text: `This is question ${i + 1} about ${subject.charAt(0).toUpperCase() + subject.slice(1)}`,
              subject: subject,
              options: [
                { id: `q-${i + 1}-a`, text: `Option A for question ${i + 1}`, isCorrect: i % 4 === 0 },
                { id: `q-${i + 1}-b`, text: `Option B for question ${i + 1}`, isCorrect: i % 4 === 1 },
                { id: `q-${i + 1}-c`, text: `Option C for question ${i + 1}`, isCorrect: i % 4 === 2 },
                { id: `q-${i + 1}-d`, text: `Option D for question ${i + 1}`, isCorrect: i % 4 === 3 }
              ],
              marks: 4,
              negativeMarks: 1
            };
          });
          setQuestions(mockQuestions);
        }

        // Initialize question status and selected options
        // Use the questions we've already loaded
        const questionsToInitialize = mockQuestions.length > 0 ? mockQuestions : testQuestions;
        const totalQuestions = questionsToInitialize.length;
        console.log(`Initializing status for ${totalQuestions} questions`);

        // Create arrays for status and options
        const initialStatus = Array(totalQuestions).fill("not-visited");
        const initialOptions = Array(totalQuestions).fill(null);

        // Set the state
        setQuestionStatus(initialStatus);
        setSelectedOptions(initialOptions);

        // Reset all counters and set not-visited to total questions
        setCounters({
          "not-visited": totalQuestions,
          "unanswered": 0,
          "answered": 0,
          "review": 0,
          "review-with-answer": 0
        });

        // Mark the first question as visited
        if (totalQuestions > 0) {
          setTimeout(() => {
            updateQuestionStatus(0, "unanswered");
          }, 100);
        }

      } catch (err) {
        console.error("Error loading test:", err);
        setError("Test unavailable. Please refresh or contact support.");
      } finally {
        setIsLoading(false);
      }
    };

    loadTest();

    // Start the timer
    startTimer();

    // Security measures
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopyPaste);
    document.addEventListener('cut', handleCopyPaste);
    document.addEventListener('paste', handleCopyPaste);
    document.addEventListener('keydown', handleKeyDown);

    // Cleanup
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopyPaste);
      document.removeEventListener('cut', handleCopyPaste);
      document.removeEventListener('paste', handleCopyPaste);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [id]);

  // Security functions
  const handleVisibilityChange = () => {
    if (document.hidden) {
      alert('You are not allowed to switch tabs or minimize the window during the test.');
    }
  };

  const handleBeforeUnload = (e: BeforeUnloadEvent) => {
    e.preventDefault();
    e.returnValue = '';
    return 'Are you sure you want to leave? Your progress will be lost.';
  };

  const handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  const handleCopyPaste = (e: ClipboardEvent) => {
    e.preventDefault();
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if ((e.ctrlKey && (e.key === 'w' || e.key === 'W' || e.key === 'r' || e.key === 'R')) ||
        (e.altKey && e.key === 'F4') ||
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C'))) {
      e.preventDefault();
    }
  };

  // Timer function
  const startTimer = () => {
    timerRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev.minutes === 0 && prev.seconds === 0) {
          if (timerRef.current) clearInterval(timerRef.current);
          return prev;
        }

        if (prev.seconds === 0) {
          return { minutes: prev.minutes - 1, seconds: 59 };
        } else {
          return { minutes: prev.minutes, seconds: prev.seconds - 1 };
        }
      });
    }, 1000);
  };

  // Update question status
  const updateQuestionStatus = (questionIndex: number, newStatus: QuestionStatus) => {
    // Validate question index
    if (questionIndex < 0 || questionIndex >= questions.length) {
      console.error(`Invalid question index: ${questionIndex}`);
      return;
    }

    const oldStatus = questionStatus[questionIndex];

    // Don't update if status is the same
    if (oldStatus === newStatus) {
      console.log(`Question ${questionIndex + 1} status unchanged: ${oldStatus}`);
      return;
    }

    console.log(`Updating question ${questionIndex + 1} status from ${oldStatus} to ${newStatus}`);

    setQuestionStatus(prev => {
      const updated = [...prev];
      updated[questionIndex] = newStatus;
      return updated;
    });

    // Update counters
    setCounters(prev => {
      const updated = { ...prev };

      // Decrement old status counter
      if (oldStatus) {
        updated[oldStatus] = Math.max(0, updated[oldStatus] - 1);

        // Special handling for review-with-answer
        if (oldStatus === "review-with-answer") {
          updated["answered"] = Math.max(0, updated["answered"] - 1);
        }
      }

      // Increment new status counter
      updated[newStatus] = (updated[newStatus] || 0) + 1;

      // Special handling for review-with-answer
      if (newStatus === "review-with-answer") {
        updated["answered"] = (updated["answered"] || 0) + 1;
      }

      console.log("Updated counters:", updated);
      return updated;
    });
  };

  // Timer functionality
  useEffect(() => {
    // Start with 174 minutes and 17 seconds
    let totalSeconds = 174 * 60 + 17;

    timerRef.current = setInterval(() => {
      if (totalSeconds > 0) {
        totalSeconds--;
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        setTimeRemaining({ minutes, seconds });
      } else {
        // Time's up - submit the test automatically
        if (timerRef.current) clearInterval(timerRef.current);
        toast.warning("Time's up! Your test is being submitted automatically.");
        setTimeout(() => handleSubmitTest(), 2000);
      }
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Handle option selection
  const handleOptionSelect = (option: string) => {
    if (!currentQuestionData || currentQuestionIndex === -1) {
      console.error("Cannot select option: No current question data");
      return;
    }

    console.log(`Selecting option ${option} for question at index ${currentQuestionIndex}`);

    setSelectedOptions(prev => {
      const updated = [...prev];
      updated[currentQuestionIndex] = option;
      return updated;
    });

    if (questionStatus[currentQuestionIndex] === "review") {
      updateQuestionStatus(currentQuestionIndex, "review-with-answer");
    } else {
      updateQuestionStatus(currentQuestionIndex, "answered");
    }
  };

  // Handle mark for review
  const handleMarkReview = () => {
    if (!currentQuestionData || currentQuestionIndex === -1) {
      console.error("Cannot mark for review: No current question data");
      return;
    }

    console.log(`Marking question at index ${currentQuestionIndex} for review`);

    const selectedOption = selectedOptions[currentQuestionIndex];

    if (selectedOption) {
      updateQuestionStatus(currentQuestionIndex, "review-with-answer");
    } else {
      updateQuestionStatus(currentQuestionIndex, "review");
    }
  };

  // Handle clear selection
  const handleClearSelection = () => {
    if (!currentQuestionData || currentQuestionIndex === -1) {
      console.error("Cannot clear selection: No current question data");
      return;
    }

    console.log(`Clearing selection for question at index ${currentQuestionIndex}`);

    setSelectedOptions(prev => {
      const updated = [...prev];
      updated[currentQuestionIndex] = null;
      return updated;
    });

    if (questionStatus[currentQuestionIndex] === "answered" ||
        questionStatus[currentQuestionIndex] === "review-with-answer") {
      updateQuestionStatus(currentQuestionIndex, "unanswered");
    }
  };

  // Handle navigation
  const handlePrevQuestion = () => {
    if (currentQuestion > 1) {
      if (currentQuestionData && currentQuestionIndex !== -1 && questionStatus[currentQuestionIndex] === "not-visited") {
        updateQuestionStatus(currentQuestionIndex, "unanswered");
      }
      setCurrentQuestion(prev => prev - 1);
    }
  };

  const handleNextQuestion = () => {
    if (filteredQuestions.length > 0 && currentQuestion < filteredQuestions.length) {
      if (currentQuestionData && currentQuestionIndex !== -1 && questionStatus[currentQuestionIndex] === "not-visited") {
        updateQuestionStatus(currentQuestionIndex, "unanswered");
      }
      setCurrentQuestion(prev => prev + 1);
    }
  };

  // Handle question selection from status list
  const handleQuestionSelect = (questionNumber: number) => {
    // Find the question in the full questions array
    const selectedQuestion = questions[questionNumber - 1];
    if (!selectedQuestion) {
      console.error(`Cannot select question ${questionNumber}: Question not found`);
      return;
    }

    console.log(`Selecting question ${questionNumber} (${selectedQuestion.subject})`);

    // If the question is from a different subject, switch to that subject
    if (selectedQuestion.subject !== subject) {
      console.log(`Switching subject from ${subject} to ${selectedQuestion.subject}`);
      setSubject(selectedQuestion.subject);

      // We need to wait for the filteredQuestions to update before setting currentQuestion
      setTimeout(() => {
        // Find the position of this question in the filtered list for the new subject
        const filteredIndex = questions
          .filter(q => q.subject === selectedQuestion.subject)
          .findIndex(q => q.id === selectedQuestion.id);

        if (filteredIndex !== -1) {
          setCurrentQuestion(filteredIndex + 1);
        }
      }, 0);
    } else {
      // Find the position of this question in the filtered list
      const filteredIndex = filteredQuestions.findIndex(q => q.id === selectedQuestion.id);

      if (filteredIndex !== -1) {
        // Update current question status if needed
        if (currentQuestionData && currentQuestionIndex !== -1 && questionStatus[currentQuestionIndex] === "not-visited") {
          updateQuestionStatus(currentQuestionIndex, "unanswered");
        }

        // Set the new current question
        setCurrentQuestion(filteredIndex + 1);
      }
    }
  };

  // Handle test submission
  const handleSubmitTest = () => {
    if (window.confirm("Are you sure you want to submit the test? You cannot change your answers after submission.")) {
      // Calculate time taken
      const totalSeconds = 174 * 60 + 17 - (timeRemaining.minutes * 60 + timeRemaining.seconds);
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      setTimeTaken({ minutes, seconds });

      // Calculate results
      const totalQuestions = questions.length;
      let correctCount = 0;
      let incorrectCount = 0;
      let unattemptedCount = 0;

      // In a real app, you would compare with correct answers from the server
      // This is a simplified example where we're using the isCorrect property
      questions.forEach((question, index) => {
        const selectedOption = selectedOptions[index];
        if (!selectedOption) {
          unattemptedCount++;
        } else {
          // Find if the selected option is correct
          // This is a simplified example - in a real app, you'd have proper answer checking
          const optionIndex = selectedOption.charCodeAt(0) - 65; // Convert A, B, C, D to 0, 1, 2, 3
          if (question.options[optionIndex]?.isCorrect) {
            correctCount++;
          } else {
            incorrectCount++;
          }
        }
      });

      // Calculate score and accuracy
      const score = correctCount * 4 - incorrectCount; // Assuming 4 marks per correct answer and -1 for incorrect
      const totalScore = totalQuestions * 4;
      const accuracy = Math.round((correctCount / (correctCount + incorrectCount)) * 100) || 0;

      // In a real app, these would be calculated based on comparing with other students
      // For now, we'll use mock data
      const batchRank = 3;
      const batchTotal = 45;
      const instituteRank = 17;
      const instituteTotal = 230;
      const percentile = 92;

      setTestResults({
        score: score > 0 ? score : 0,
        totalScore,
        accuracy,
        correctAnswers: correctCount,
        incorrectAnswers: incorrectCount,
        partiallyCorrectAnswers: 0, // Not implemented in this example
        unattemptedQuestions: unattemptedCount,
        batchRank,
        batchTotal,
        instituteRank,
        instituteTotal,
        percentile
      });

      // Stop the timer
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }

      // Set test as submitted
      setIsTestSubmitted(true);
    }
  };

  // Handle view solutions
  const handleViewSolutions = () => {
    // In a real app, you would navigate to a solutions page
    toast.info("Solutions feature will be implemented soon!");
  };

  // Get status icon based on question status
  const getStatusIcon = (status: QuestionStatus) => {
    switch (status) {
      case "not-visited":
        return <Square className="h-4 w-4 text-gray-400" />;
      case "unanswered":
        return <X className="h-4 w-4 text-red-500" />;
      case "answered":
        return <CheckSquare className="h-4 w-4 text-green-500" />;
      case "review":
        return <HelpCircle className="h-4 w-4 text-yellow-500" />;
      case "review-with-answer":
        return <Search className="h-4 w-4 text-purple-500" />;
      default:
        return <Square className="h-4 w-4 text-gray-400" />;
    }
  };

  // Get status color based on question status
  const getStatusColor = (status: QuestionStatus) => {
    switch (status) {
      case "not-visited":
        return "bg-gray-200";
      case "unanswered":
        return "bg-red-100 border-red-500";
      case "answered":
        return "bg-green-100 border-green-500";
      case "review":
        return "bg-yellow-100 border-yellow-500";
      case "review-with-answer":
        return "bg-purple-100 border-purple-500";
      default:
        return "bg-gray-200";
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <p className="text-gray-500">Loading test...</p>
        </div>
      </div>
    );
  }

  if (error || !test) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 p-4">
        <Alert variant="destructive" className="mb-6 max-w-md">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error || "Test not found"}</AlertDescription>
        </Alert>
        <Button
          onClick={() => navigate("/tests")}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Tests
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-gray-100 text-gray-800 min-h-screen">
      {isTestSubmitted ? (
        <>
          <TestResultsSummary
            score={testResults.score}
            totalScore={testResults.totalScore}
            accuracy={testResults.accuracy}
            timeTaken={timeTaken}
            totalQuestions={questions.length}
            correctAnswers={testResults.correctAnswers}
            incorrectAnswers={testResults.incorrectAnswers}
            partiallyCorrectAnswers={testResults.partiallyCorrectAnswers}
            unattemptedQuestions={testResults.unattemptedQuestions}
            onViewSolutions={handleViewSolutions}
          />
          <RankSummary
            batchRank={testResults.batchRank}
            batchTotal={testResults.batchTotal}
            instituteRank={testResults.instituteRank}
            instituteTotal={testResults.instituteTotal}
            percentile={testResults.percentile}
          />
        </>
      ) : (
        <>
        {/* Main content */}
        <div className="main-content max-w-4xl mx-auto mt-10 p-6 bg-white shadow-lg rounded-lg">
        <header className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">{test?.title}</h1>
          <div className="timer">
            <span id="timer">
              {timeRemaining.minutes}:{timeRemaining.seconds < 10 ? '0' : ''}{timeRemaining.seconds}
            </span> MIN
          </div>
          <Button
            className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
            onClick={handleSubmitTest}
          >
            Submit
          </Button>
        </header>

        <section className="mb-6">
          <div className="flex flex-col">
            {/* Subject Tabs */}
            <div className="flex w-full overflow-x-auto bg-gray-100 border border-gray-200" role="tablist">
              {[
                { id: "physics", label: "Physics" },
                { id: "chemistry", label: "Chemistry" },
                { id: "mathematics", label: "Mathematics" }
              ].map((tab) => (
                <button
                  key={tab.id}
                  className={`py-2 px-4 font-medium text-sm whitespace-nowrap ${subject === tab.id ?
                    'text-white bg-blue-600' :
                    'text-gray-700 hover:text-blue-600 hover:bg-gray-50'}`}
                  onClick={() => {
                    setSubject(tab.id);
                    setCurrentQuestion(1);
                  }}
                  role="tab"
                  aria-selected={subject === tab.id}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Question Info */}
            <div className="flex justify-between items-center p-4 bg-gray-50">
              <div className="flex items-center gap-2">
                <span className="font-medium">SECTIONS</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-medium">Question <span id="question-number">{currentQuestion}</span>/{filteredQuestions.length}</span>
                <div className="bg-gray-200 px-3 py-1 rounded-lg text-sm">+4 / -1</div>
              </div>
            </div>
          </div>
        </section>

        <section id="question-container" className="mb-6">
          <div id="question" className="mt-4 text-lg font-medium">
            {currentQuestionData?.text || "Question will appear here..."}
          </div>

          <div id="options" className="mt-4">
            {currentQuestionData?.options.map((option, index) => {
              const optionLetter = String.fromCharCode(65 + index); // A, B, C, D
              return (
                <div
                  key={index}
                  className={`option-container ${selectedOptions[currentQuestionIndex] === optionLetter ? 'selected' : ''}`}
                  data-option={optionLetter}
                  onClick={() => handleOptionSelect(optionLetter)}
                >
                  {optionLetter}) {option.text}
                </div>
              );
            })}
          </div>

          <div className="flex justify-center gap-4 mt-4">
            <Button
              id="mark-review-btn"
              className="px-4 py-2 bg-blue-400 text-white rounded-lg hover:bg-blue-500"
              onClick={handleMarkReview}
            >
              Mark Review
            </Button>
            <Button
              id="clear-selection-btn"
              className="px-4 py-2 bg-blue-400 text-white rounded-lg hover:bg-blue-500"
              onClick={handleClearSelection}
            >
              Clear Selection
            </Button>
          </div>
        </section>

        <footer className="flex justify-between mt-4">
          <Button
            id="prev-btn"
            className="px-4 py-2 bg-yellow-400 text-white rounded-lg hover:bg-yellow-500"
            onClick={handlePrevQuestion}
            disabled={currentQuestion === 1}
          >
            Previous
          </Button>
          <Button
            id="clear-response-btn"
            className="px-4 py-2 bg-red-400 text-white rounded-lg hover:bg-red-500"
            onClick={handleClearSelection}
          >
            Clear Response
          </Button>
          <Button
            id="next-btn"
            className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
            onClick={handleNextQuestion}
            disabled={currentQuestion === filteredQuestions.length}
          >
            Save & Next
          </Button>
        </footer>
      </div>

      {/* Question status sidebar */}
      <div className="aside-right">
        <h2 className="text-lg font-bold mb-4">Question Status</h2>
        <div className="grid grid-cols-5 gap-1 mt-4" id="question-status-list">
          {questionStatus.map((status, index) => {
            // Get the question at this index
            const q = questions[index];
            if (!q) return null;

            // Check if this question is from the current subject
            const isCurrentSubject = q.subject === subject;

            // Check if this is the current question
            const isCurrent = currentQuestionIndex === index;

            return (
              <div
                key={index}
                className={`question-status ${status} ${isCurrent ? 'current' : ''} ${!isCurrentSubject ? 'opacity-50' : ''}`}
                onClick={() => handleQuestionSelect(index + 1)}
                title={`Question ${index + 1} (${q.subject.charAt(0).toUpperCase() + q.subject.slice(1)})`}
              >
                {index + 1}
              </div>
            );
          })}
        </div>

        <div className="status-legend">
          <div><div className="color-box bg-gray-300"></div>Not Visited <span className="font-semibold ml-auto">{counters["not-visited"]}</span></div>
          <div><div className="color-box bg-red-400"></div>Un-answered <span className="font-semibold ml-auto">{counters["unanswered"]}</span></div>
          <div><div className="color-box bg-green-400"></div>Answered <span className="font-semibold ml-auto">{counters["answered"]}</span></div>
          <div><div className="color-box bg-yellow-400"></div>Review <span className="font-semibold ml-auto">{counters["review"]}</span></div>
          <div><div className="color-box bg-purple-400"></div>Review with Answer <span className="font-semibold ml-auto">{counters["review-with-answer"]}</span></div>
        </div>
      </div>
      </>
      )}

      {/* CSS styles */}
      <style jsx>{`
        .option-container {
            border: 2px solid #ddd;
            border-radius: 8px;
            padding: 12px;
            margin: 8px 0;
            cursor: pointer;
            transition: all 0.3s ease-in-out;
            display: flex;
            align-items: center;
        }
        .option-container:hover {
            background-color: #f3f4f6;
        }
        .selected {
            background-color: #e0edff;
            border-color: #3b82f6;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        .timer {
            font-size: 1.2rem;
            color: red;
            font-weight: bold;
            display: flex;
            align-items: center;
        }
        .aside-right {
            position: fixed;
            right: 0;
            top: 0;
            height: 100vh;
            width: 300px;
            background: #fff;
            box-shadow: -2px 0 5px rgba(0, 0, 0, 0.1);
            padding: 20px;
            overflow-y: auto;
        }
        .question-status {
            display: flex;
            justify-content: center;
            align-items: center;
            width: 40px;
            height: 40px;
            border-radius: 50%;
            cursor: pointer;
            transition: all 0.2s ease;
            font-size: 14px;
            font-weight: 600;
            color: #000;
            margin: 5px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
            border: 2px solid transparent;
            position: relative;
            z-index: 1;
        }

        .question-status:hover {
            transform: scale(1.1);
            box-shadow: 0 2px 5px rgba(0,0,0,0.2);
            z-index: 2;
        }

        .question-status.current {
            border-color: #3b82f6 !important;
            box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.4);
            transform: scale(1.05);
            z-index: 3;
        }
        .question-status.not-visited {
            background-color: #e2e8f0;
        }
        .question-status.unanswered {
            background-color: #f87171;
        }
        .question-status.answered {
            background-color: #4ade80;
        }
        .question-status.review {
            background-color: #fbbf24;
        }
        .question-status.review-with-answer {
            background-color: #a78bfa;
        }
        .main-content {
            margin-right: 320px;
        }
        .status-legend {
            display: flex;
            flex-direction: column;
            gap: 10px;
            margin-top: 24px;
            padding: 16px;
            background-color: #f8fafc;
            border-radius: 8px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.05);
            border: 1px solid #e2e8f0;
        }
        .status-legend div {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 13px;
            justify-content: space-between;
            padding: 4px 0;
        }
        .status-legend .color-box {
            width: 18px;
            height: 18px;
            border-radius: 50%;
            border: 1px solid rgba(0,0,0,0.1);
            box-shadow: 0 1px 2px rgba(0,0,0,0.05);
        }
      `}</style>
    </div>
  );
};

export default TakeTest;
