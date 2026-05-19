import { create } from 'zustand';
import axios from 'axios';

const API_URL = 'http://localhost:3001/api/courses';

export const useCourseStore = create((set) => ({
  courses: [],
  isLoading: false,
  error: null,

  fetchCourses: async () => {
    set({ isLoading: true });
    try {
      const { data } = await axios.get(API_URL, { withCredentials: true });
      set({ courses: data, error: null });
    } catch (error) {
      set({ error: error.response?.data?.error || 'Failed to fetch courses' });
    } finally {
      set({ isLoading: false });
    }
  },

  addCourse: async (courseData) => {
    try {
      const { data } = await axios.post(API_URL, courseData, { withCredentials: true });
      set((state) => ({ courses: [...state.courses, data], error: null }));
    } catch (error) {
      set({ error: error.response?.data?.error || 'Failed to add course' });
      throw error;
    }
  },

  updateCourse: async (id, courseData) => {
    try {
      const { data } = await axios.put(`${API_URL}/${id}`, courseData, { withCredentials: true });
      set((state) => ({
        courses: state.courses.map((c) => (c.id === id ? data : c)),
        error: null,
      }));
    } catch (error) {
      set({ error: error.response?.data?.error || 'Failed to update course' });
      throw error;
    }
  },

  deleteCourse: async (id) => {
    try {
      await axios.delete(`${API_URL}/${id}`, { withCredentials: true });
      set((state) => ({
        courses: state.courses.filter((c) => c.id !== id),
        error: null,
      }));
    } catch (error) {
      set({ error: error.response?.data?.error || 'Failed to delete course' });
      throw error;
    }
  },
}));
