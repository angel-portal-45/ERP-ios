import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import Axios from 'axios';
import { BASE_URL } from '@env';
import AsyncStorage from '@react-native-async-storage/async-storage';


// 🔄 GET Student Profile
export const getStudentProfile = createAsyncThunk(
  'student/getProfile',
  async (_, thunkAPI) => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        console.log('No Token Found');
        return thunkAPI.rejectWithValue('No Authentication');
      }
      // console.log('Student Token:', token);
      const response = await Axios.get(`${BASE_URL}/profile/user/`, {
        headers: {
          Authorization: `Token ${token}`,
        },
      });
      // console.log('response',response);
      return response.data;
    } catch (err) {
      if (err.response) {
        console.log('Error Status:', err.response.status);
        console.log('Error Headers:', err.response.headers);
        console.log('Error Data:', err.response.data);
      } else if (err.request) {
      console.log('Request error:', err.request) 
      }
      return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to fetch profile');
    }
  }
);

// ✏️ UPDATE Student Profile
export const updateStudentProfile = createAsyncThunk(
  'student/updateProfile',
  async (updatedData, thunkAPI) => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        return thunkAPI.rejectWithValue('No Authentication');
      }

      const formData = new FormData();
    formData.append('first_name', updatedData.first_name?.trim() || '');
    formData.append('address', updatedData.address?.trim() || '');
    formData.append('contact_number', updatedData.contact_number?.trim() || '');
    formData.append('username', updatedData.username?.trim() || '');

  if (updatedData.profile_picture) {
  const uri = updatedData.profile_picture;
  const fileName = uri.split('/').pop();
  const fileType = fileName?.split('.').pop();

  formData.append('profile_picture', {
    uri,
    name: fileName || 'profile.jpg',
    type: `image/${fileType || 'jpeg'}`,
  });
}
      const response = await Axios.put(`${BASE_URL}/profile/student/`, formData, {
        headers: {
          Authorization: `Token ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      // console.log('response', response)

      return response.data;
    } catch (err) {
      console.log('Full error response:', err?.response?.data || err.message);
      return thunkAPI.rejectWithValue('Failed to update profile');
    }
  }
);

const studentSlice = createSlice({
  name: 'student',
  initialState: {
    profile: null,
    loading: false,
    error: null,
    updateStatus: null,
  },
  reducers: {
    clearStudentProfile: (state) => {
      state.profile = null;
      state.loading = false;
      state.error = null;
      state.updateStatus = null;
    },
  },
  extraReducers: builder => {
    builder
      // GET
      .addCase(getStudentProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getStudentProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.profile = action.payload;
      })
      .addCase(getStudentProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // UPDATE
      .addCase(updateStudentProfile.pending, (state) => {
        state.loading = true;
        state.updateStatus = 'pending';
      })
      .addCase(updateStudentProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.updateStatus = 'success';
        state.profile = action.payload;
      })
      .addCase(updateStudentProfile.rejected, (state, action) => {
        state.loading = false;
        state.updateStatus = 'failed';
        state.error = action.payload;
      });
  },
});

export const { clearStudentProfile } = studentSlice.actions;
export default studentSlice.reducer;
