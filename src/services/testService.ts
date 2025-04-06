import { supabase } from "@/integrations/supabase/client";
import { TestSchedule } from "@/types/test";
import { Question } from "@/components/TestQuestionForm";
import { toast } from "sonner";

// Fallback test data in case Supabase tables don't exist yet
const fallbackTests: TestSchedule[] = [
  {
    id: "1",
    title: "JEE Main Test Series - 6 Test Paper (Full Syllabus Test)",
    instructor: "LAKSHYA",
    date: "2025/01/20",
    time: "02:00 PM - 05:00 PM",
    duration: "3 hours",
    status: "ONLINE",
    participants: ["Class 12 - Science"]
  },
  {
    id: "2",
    title: "12th Class Online Test (P Block Elements) Chemistry",
    instructor: "LAKSHYA",
    date: "2025/01/09",
    time: "07:30 PM - 08:30 PM",
    duration: "1 hour",
    status: "ONLINE",
    participants: ["Class 12 - Science"]
  },
  {
    id: "3",
    title: "12th Class Online Test (Organic Chemistry) Chemistry",
    instructor: "LAKSHYA",
    date: "2025/01/08",
    time: "07:30 PM - 08:30 PM",
    duration: "1 hour",
    status: "ONLINE",
    participants: ["Class 12 - Science"]
  }
];

// Flag to track if we've shown the Supabase setup message
let hasShownSupabaseSetupMessage = false;

/**
 * Check if the required Supabase tables exist
 */
const checkSupabaseTables = async (): Promise<boolean> => {
  try {
    // Try to query the tests table
    const { error } = await supabase
      .from("tests")
      .select("id")
      .limit(1);

    // If there's a 404 error, the table doesn't exist
    if (error && error.code === "PGRST116") {
      if (!hasShownSupabaseSetupMessage) {
        toast.error(
          "Supabase tables not set up. Please run the SQL script in supabase/migrations/create_test_tables.sql"
        );
        hasShownSupabaseSetupMessage = true;
      }
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error checking Supabase tables:", error);
    return false;
  }
};

/**
 * Fetch all tests from Supabase
 */
export const fetchTests = async (): Promise<TestSchedule[]> => {
  try {
    // Check if Supabase tables exist
    const tablesExist = await checkSupabaseTables();
    if (!tablesExist) {
      console.log("Using fallback test data since Supabase tables don't exist");
      return fallbackTests;
    }

    const { data, error } = await supabase
      .from("tests")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    // Convert Supabase data to TestSchedule format
    return data.map((test) => ({
      id: test.id,
      title: test.title,
      instructor: test.instructor,
      date: test.date,
      time: test.time,
      duration: test.duration,
      status: test.status as "ONLINE" | "OFFLINE",
      participants: test.participants || [],
    }));
  } catch (error: any) {
    console.error("Error fetching tests:", error);
    toast.error("Failed to load tests");
    return fallbackTests;
  }
};

/**
 * Create a new test in Supabase
 */
export const createTest = async (test: Omit<TestSchedule, "id">): Promise<TestSchedule | null> => {
  try {
    // Check if Supabase tables exist
    const tablesExist = await checkSupabaseTables();
    if (!tablesExist) {
      // Generate a new ID for the test
      const newId = (fallbackTests.length + 1).toString();
      const newTest: TestSchedule = {
        id: newId,
        title: test.title,
        instructor: test.instructor,
        date: test.date,
        time: test.time,
        duration: test.duration,
        status: test.status,
        participants: test.participants || [],
      };

      // Add to fallback tests
      fallbackTests.push(newTest);

      return newTest;
    }

    const { data: userData } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from("tests")
      .insert({
        title: test.title,
        instructor: test.instructor,
        date: test.date,
        time: test.time,
        duration: test.duration,
        status: test.status,
        participants: test.participants || [],
        created_at: new Date().toISOString(),
        created_by: userData.user?.id || null,
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return {
      id: data.id,
      title: data.title,
      instructor: data.instructor,
      date: data.date,
      time: data.time,
      duration: data.duration,
      status: data.status as "ONLINE" | "OFFLINE",
      participants: data.participants || [],
    };
  } catch (error: any) {
    console.error("Error creating test:", error);
    toast.error("Failed to create test in Supabase. Using local storage instead.");

    // Fallback to local storage
    const newId = (fallbackTests.length + 1).toString();
    const newTest: TestSchedule = {
      id: newId,
      title: test.title,
      instructor: test.instructor,
      date: test.date,
      time: test.time,
      duration: test.duration,
      status: test.status,
      participants: test.participants || [],
    };

    // Add to fallback tests
    fallbackTests.push(newTest);

    return newTest;
  }
};

/**
 * Update an existing test in Supabase
 */
export const updateTest = async (test: TestSchedule): Promise<boolean> => {
  try {
    // Check if Supabase tables exist
    const tablesExist = await checkSupabaseTables();
    if (!tablesExist) {
      // Update in fallback tests
      const index = fallbackTests.findIndex(t => t.id === test.id);
      if (index !== -1) {
        fallbackTests[index] = test;
        return true;
      }
      return false;
    }

    const { error } = await supabase
      .from("tests")
      .update({
        title: test.title,
        instructor: test.instructor,
        date: test.date,
        time: test.time,
        duration: test.duration,
        status: test.status,
        participants: test.participants || [],
        updated_at: new Date().toISOString(),
      })
      .eq("id", test.id);

    if (error) {
      throw error;
    }

    return true;
  } catch (error: any) {
    console.error("Error updating test:", error);
    toast.error("Failed to update test in Supabase. Using local storage instead.");

    // Fallback to local storage
    const index = fallbackTests.findIndex(t => t.id === test.id);
    if (index !== -1) {
      fallbackTests[index] = test;
      return true;
    }
    return false;
  }
};

/**
 * Delete a test from Supabase
 */
export const deleteTest = async (id: string): Promise<boolean> => {
  try {
    // Check if Supabase tables exist
    const tablesExist = await checkSupabaseTables();
    if (!tablesExist) {
      // Delete from fallback tests
      const index = fallbackTests.findIndex(t => t.id === id);
      if (index !== -1) {
        fallbackTests.splice(index, 1);
        return true;
      }
      return false;
    }

    // First delete all related questions and options (cascade delete not assumed)
    const { data: questions } = await supabase
      .from("test_questions")
      .select("id")
      .eq("test_id", id);

    if (questions && questions.length > 0) {
      const questionIds = questions.map(q => q.id);

      // Delete options for all questions
      await supabase
        .from("test_options")
        .delete()
        .in("question_id", questionIds);

      // Delete questions
      await supabase
        .from("test_questions")
        .delete()
        .eq("test_id", id);
    }

    // Delete the test
    const { error } = await supabase
      .from("tests")
      .delete()
      .eq("id", id);

    if (error) {
      throw error;
    }

    return true;
  } catch (error: any) {
    console.error("Error deleting test:", error);
    toast.error("Failed to delete test in Supabase. Using local storage instead.");

    // Fallback to local storage
    const index = fallbackTests.findIndex(t => t.id === id);
    if (index !== -1) {
      fallbackTests.splice(index, 1);
      return true;
    }
    return false;
  }
};

/**
 * Save test questions to Supabase
 */
export const saveTestQuestions = async (testId: string, questions: Question[]): Promise<boolean> => {
  try {
    // Check if Supabase tables exist
    const tablesExist = await checkSupabaseTables();
    if (!tablesExist) {
      // Save to localStorage instead
      localStorage.setItem(`test_questions_${testId}`, JSON.stringify(questions));
      toast.success("Questions saved to local storage");
      return true;
    }

    // For each question, save it and its options
    for (const question of questions) {
      // Save the question
      const { data: questionData, error: questionError } = await supabase
        .from("test_questions")
        .insert({
          test_id: testId,
          text: question.text,
          subject: question.subject,
          image_url: question.imageUrl || null,
          solution: question.solution || null,
          marks: question.marks || 4,
          negative_marks: question.negativeMarks || 1,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (questionError) {
        throw questionError;
      }

      // Save options for this question
      for (const option of question.options) {
        const { error: optionError } = await supabase
          .from("test_options")
          .insert({
            question_id: questionData.id,
            option_id: option.id,
            text: option.text,
            is_correct: option.isCorrect,
            image_url: option.imageUrl || null,
            created_at: new Date().toISOString(),
          });

        if (optionError) {
          throw optionError;
        }
      }
    }

    return true;
  } catch (error: any) {
    console.error("Error saving test questions:", error);
    toast.error("Failed to save test questions to Supabase. Using local storage instead.");

    // Fallback to localStorage
    localStorage.setItem(`test_questions_${testId}`, JSON.stringify(questions));
    return true;
  }
};

/**
 * Fetch test questions for a specific test
 */
export const fetchTestQuestions = async (testId: string): Promise<Question[]> => {
  try {
    // Check if Supabase tables exist
    const tablesExist = await checkSupabaseTables();
    if (!tablesExist) {
      // Try to get from localStorage
      const savedQuestions = localStorage.getItem(`test_questions_${testId}`);
      if (savedQuestions) {
        try {
          return JSON.parse(savedQuestions);
        } catch (e) {
          console.error("Error parsing saved questions:", e);
        }
      }
      return [];
    }

    // Fetch questions for the test
    const { data: questionsData, error: questionsError } = await supabase
      .from("test_questions")
      .select("*")
      .eq("test_id", testId);

    if (questionsError) {
      throw questionsError;
    }

    const questions: Question[] = [];

    // For each question, fetch its options
    for (const questionData of questionsData) {
      const { data: optionsData, error: optionsError } = await supabase
        .from("test_options")
        .select("*")
        .eq("question_id", questionData.id);

      if (optionsError) {
        throw optionsError;
      }

      // Map options to the expected format
      const options = optionsData.map(option => ({
        id: option.option_id,
        text: option.text,
        isCorrect: option.is_correct,
        imageUrl: option.image_url || "",
      }));

      // Add the question with its options
      questions.push({
        id: questionData.id,
        text: questionData.text,
        subject: questionData.subject as "physics" | "chemistry" | "mathematics",
        imageUrl: questionData.image_url || undefined,
        solution: questionData.solution || undefined,
        marks: questionData.marks || undefined,
        negativeMarks: questionData.negative_marks || undefined,
        options,
      });
    }

    return questions;
  } catch (error: any) {
    console.error("Error fetching test questions:", error);
    toast.error("Failed to load test questions from Supabase. Checking local storage.");

    // Try to get from localStorage as fallback
    const savedQuestions = localStorage.getItem(`test_questions_${testId}`);
    if (savedQuestions) {
      try {
        return JSON.parse(savedQuestions);
      } catch (e) {
        console.error("Error parsing saved questions:", e);
      }
    }
    return [];
  }
};
