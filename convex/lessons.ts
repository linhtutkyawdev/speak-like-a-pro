import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { api } from "./_generated/api";

export const createLesson = mutation({
  args: {
    courseId: v.id("courses"),
    title: v.string(),
    sentences: v.array(v.object({ text: v.string(), wordCount: v.number() })),
    phrases: v.array(v.string()),
    images: v.optional(v.array(v.union(v.string(), v.null()))),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    const userRole = await ctx.runQuery(api.users.getUserRole, {
      clerkUserId: identity.subject,
    });

    if (userRole !== "admin") {
      throw new Error("Unauthorized: Only admins can create lessons.");
    }

    // Calculate wordCount for each sentence, excluding punctuation
    const sentencesWithWordCount = args.sentences.map((s) => {
      const cleanedText = s.text
        .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "")
        .replace(/\s{2,}/g, " ");
      return {
        text: s.text,
        wordCount: cleanedText.split(/\s+/).filter(Boolean).length,
      };
    });

    const newLessonId = await ctx.db.insert("lessons", {
      courseId: args.courseId,
      title: args.title,
      sentences: sentencesWithWordCount,
      phrases: args.phrases,
      images: args.images,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    return newLessonId;
  },
});

export const getLessonsByCourseId = query({
  args: { courseId: v.optional(v.id("courses")) },
  handler: async (ctx, args) => {
    if (!args.courseId) {
      return [];
    }
    return await ctx.db
      .query("lessons")
      .withIndex("by_course_id", (q) => q.eq("courseId", args.courseId!))
      .order("asc") // Order by _creationTime by default, which is equivalent to createdAt for new documents
      .collect();
  },
});

export const getLesson = query({
  args: { lessonId: v.id("lessons") },
  handler: async (ctx, args) => {
    const lesson = await ctx.db.get(args.lessonId);

    if (!lesson) {
      return null;
    }

    // If there are image IDs, convert them to URLs
    if (lesson.images && lesson.images.length > 0) {
      const imageUrls = await Promise.all(
        lesson.images.map(async (imageId) => {
          if (imageId) {
            return await ctx.storage.getUrl(imageId as any); // Cast to any because imageId is string | null
          }
          return null;
        })
      );
      return { ...lesson, images: imageUrls };
    }

    return lesson;
  },
});

export const listAllLessons = query({
  handler: async (ctx) => {
    return await ctx.db.query("lessons").collect();
  },
});

export const getTotalLessons = query({
  handler: async (ctx) => {
    const lessons = await ctx.db.query("lessons").collect();
    return lessons.length;
  },
});

export const updateLesson = mutation({
  args: {
    lessonId: v.id("lessons"),
    title: v.optional(v.string()),
    sentences: v.optional(
      v.array(v.object({ text: v.string(), wordCount: v.number() }))
    ),
    phrases: v.optional(v.array(v.string())),
    images: v.optional(v.array(v.union(v.string(), v.null()))),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    const userRole = await ctx.runQuery(api.users.getUserRole, {
      clerkUserId: identity.subject,
    });

    if (userRole !== "admin") {
      throw new Error("Unauthorized: Only admins can update lessons.");
    }

    const { lessonId, sentences, ...rest } = args;
    let updates: any = { ...rest, updatedAt: Date.now() };

    if (sentences) {
      updates.sentences = sentences.map((s) => {
        const cleanedText = s.text
          .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "")
          .replace(/\s{2,}/g, " ");
        return {
          text: s.text,
          wordCount: cleanedText.split(/\s+/).filter(Boolean).length,
        };
      });
    }

    await ctx.db.patch(lessonId, updates);
  },
});

export const deleteLesson = mutation({
  args: { lessonId: v.id("lessons") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    const userRole = await ctx.runQuery(api.users.getUserRole, {
      clerkUserId: identity.subject,
    });

    if (userRole !== "admin") {
      throw new Error("Unauthorized: Only admins can delete lessons.");
    }

    await ctx.db.delete(args.lessonId);
  },
});
