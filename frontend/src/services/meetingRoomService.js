import axiosClient from './axiosClient';

// Constants exported from mock service originally, moved here for consistency
export const FACILITIES = [
    { id: 'projector', name: 'Máy chiếu', icon: 'ri-slideshow-line' },
    { id: 'whiteboard', name: 'Bảng trắng', icon: 'ri-artboard-line' },
    { id: 'tv', name: 'TV/Màn hình', icon: 'ri-tv-line' },
    { id: 'phone', name: 'Điện thoại hội nghị', icon: 'ri-phone-line' },
    { id: 'wifi', name: 'WiFi', icon: 'ri-wifi-line' },
    { id: 'ac', name: 'Điều hòa', icon: 'ri-wind-line' },
    { id: 'microphone', name: 'Micro', icon: 'ri-mic-line' },
    { id: 'speaker', name: 'Loa', icon: 'ri-volume-up-line' },
];

export const BUILDINGS = ['Tòa A', 'Tòa B', 'Tòa C'];

export const FLOORS = ['Tầng 1', 'Tầng 2', 'Tầng 3', 'Tầng 4', 'Tầng 5', 'Tầng 6'];

export const ROOM_STATUSES = {
    AVAILABLE: { label: 'Trống', color: 'success', icon: 'ri-checkbox-circle-line' },
    OCCUPIED: { label: 'Đang sử dụng', color: 'danger', icon: 'ri-close-circle-line' },
    MAINTENANCE: { label: 'Bảo trì', color: 'warning', icon: 'ri-tools-line' },
    INACTIVE: { label: 'Ngưng hoạt động', color: 'secondary', icon: 'ri-forbid-line' },
};

const meetingRoomService = {
    getAll: async (params) => {
        try {
            // Backend currently doesn't support pagination, but frontend expects limit/page
            // We'll pass the params directly to backend, and simulate frontend pagination if needed
            // However, the backend MeetingRoomController.getRooms only handles building, floor, minCapacity, search, status
            const queryParams = { ...params };
            const API_ENDPOINT = '/meeting-rooms';

            const response = await axiosClient.get(API_ENDPOINT, { params: queryParams });
            
            // Note: because backend directly returns an array of all matches without pagination,
            // we manually paginate here for the frontend.
            if (response.success && Array.isArray(response.data)) {
                let allData = response.data;
                const limit = params?.limit ? parseInt(params.limit, 10) : 10;
                const page = params?.page ? parseInt(params.page, 10) : 1;
                const total = allData.length;
                
                // If limit > 0, paginate. Otherwise return all (limit = 100 for calendar)
                if (limit > 0) {
                    const start = (page - 1) * limit;
                    allData = allData.slice(start, start + limit);
                }

                return {
                    success: true,
                    data: allData,
                    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }
                };
            }
            return response;
        } catch (error) {
            console.error('Lỗi lấy danh sách phòng:', error);
            return { success: false, message: error.response?.data?.message || 'Có lỗi xảy ra' };
        }
    },

    getById: async (id) => {
        try {
            return await axiosClient.get(`/meeting-rooms/${id}`);
        } catch (error) {
            return { success: false, message: error.response?.data?.message || 'Có lỗi xảy ra' };
        }
    },

    create: async (data) => {
        try {
            return await axiosClient.post('/meeting-rooms', data);
        } catch (error) {
            return { success: false, message: error.response?.data?.message || 'Có lỗi xảy ra' };
        }
    },

    update: async (id, data) => {
        try {
            return await axiosClient.patch(`/meeting-rooms/${id}`, data);
        } catch (error) {
            return { success: false, message: error.response?.data?.message || 'Có lỗi xảy ra' };
        }
    },

    delete: async (id) => {
        try {
            return await axiosClient.delete(`/meeting-rooms/${id}`);
        } catch (error) {
            return { success: false, message: error.response?.data?.message || 'Có lỗi xảy ra' };
        }
    },

    toggleActive: async (id) => {
        try {
            return await axiosClient.patch(`/meeting-rooms/${id}/toggle-active`);
        } catch (error) {
            return { success: false, message: error.response?.data?.message || 'Có lỗi xảy ra' };
        }
    },

    updateStatus: async (id, status) => {
        try {
             return await axiosClient.patch(`/meeting-rooms/${id}`, { status });
        } catch (error) {
            return { success: false, message: error.response?.data?.message || 'Có lỗi xảy ra' };
        }
    },

    getStats: async () => {
         try {
             // Calculate stats based on all active/inactive rooms
             // Because backend currently returns only active rooms if we just call /meeting-rooms without flags,
             // Note: where = { orgId, isActive: true } is fixed in backend...
             // So here we only can get stats from what is returned. 
             // We'll call getAll with limit: 1000
             const res = await axiosClient.get('/meeting-rooms');
             if (res.success && Array.isArray(res.data)) {
                const mockRooms = res.data;
                const total = mockRooms.length;
                // Since where isActive: true is hardcoded in backend getRooms, inactive = 0 from this API
                const available = mockRooms.filter(r => r.status === 'AVAILABLE').length;
                const occupied = mockRooms.filter(r => r.status === 'OCCUPIED').length;
                const maintenance = mockRooms.filter(r => r.status === 'MAINTENANCE').length;
                const inactive = 0; // We cannot count inactive right now without backend change
                return { success: true, data: { total, available, occupied, maintenance, inactive } };
             }
             return { success: true, data: { total: 0, available: 0, occupied: 0, maintenance: 0, inactive: 0 } };
         } catch (error) {
             console.error('Lỗi lấy thống kê phòng:', error);
             return { success: false };
         }
    }
};

export default meetingRoomService;
