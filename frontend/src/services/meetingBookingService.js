import axiosClient from './axiosClient';
import meetingRoomService from './meetingRoomService';

const API_URL = '/meeting-bookings';

const mapBookingToFrontend = (b) => {
    const startObj = new Date(b.startTime);
    const endObj = new Date(b.endTime);

    const yyyy = startObj.getFullYear();
    const mm = String(startObj.getMonth() + 1).padStart(2, '0');
    const dd = String(startObj.getDate()).padStart(2, '0');

    // Use actual room IDs and names from the relation
    const roomIds = b.rooms ? b.rooms.map(r => r.roomId) : [];
    const roomNames = b.rooms ? b.rooms.map(r => r.room ? (r.room.roomName || r.room.name) : `Phòng ${r.roomId}`).join(', ') : '';
    const firstRoomId = roomIds.length > 0 ? roomIds[0] : null;

    const status = b.status;

    return {
        id: b.id,
        bookingId: b.id,
        roomId: firstRoomId,
        roomIds: roomIds,
        roomName: roomNames, // Added for display convenience
        date: `${yyyy}-${mm}-${dd}T00:00:00.000Z`,
        startTime: startObj.toTimeString().substring(0, 5),
        endTime: endObj.toTimeString().substring(0, 5),
        title: b.title,
        organizer: b.organizer ? b.organizer.fullName : 'Không xác định',
        organizerId: b.organizerId,
        participants: b.participantCount || 0,
        notes: b.description || '',
        status: status,
        createdAt: b.createdAt
    };
};

const meetingBookingService = {
    // Kiểm tra trùng lịch
    checkConflict: async (data) => {
        return axiosClient.post(`${API_URL}/check-conflict`, data);
    },

    // Tạo lịch họp mới
    create: async (data) => {
        try {
            const roomIds = Array.isArray(data.roomIds)
                ? data.roomIds.map(rid => Number(rid))
                : [Number(data.roomId)];

            const localDate = new Date(data.date);
            const yyyy = localDate.getFullYear();
            const mm = String(localDate.getMonth() + 1).padStart(2, '0');
            const dd = String(localDate.getDate()).padStart(2, '0');
            const dateStr = `${yyyy}-${mm}-${dd}`;

            const payload = {
                title: data.title,
                description: data.notes || '',
                startTime: new Date(`${dateStr}T${data.startTime}:00`).toISOString(),
                endTime: new Date(`${dateStr}T${data.endTime}:00`).toISOString(),
                roomIds: roomIds,
                organizerId: data.organizerId,
                participantCount: data.participants
            };

            const res = await axiosClient.post(API_URL, payload);
            if (res.success) {
                return { success: true, data: mapBookingToFrontend(res.data) };
            }
            return res;
        } catch (error) {
            return { success: false, message: error.response?.data?.message || 'Có lỗi xảy ra' };
        }
    },

    // Sửa lịch họp
    update: async (id, data) => {
        try {
            const roomIds = Array.isArray(data.roomIds)
                ? data.roomIds.map(rid => Number(rid))
                : [Number(data.roomId)];

            const localDate = new Date(data.date);
            const yyyy = localDate.getFullYear();
            const mm = String(localDate.getMonth() + 1).padStart(2, '0');
            const dd = String(localDate.getDate()).padStart(2, '0');
            const dateStr = `${yyyy}-${mm}-${dd}`;

            const payload = {
                title: data.title,
                description: data.notes || '',
                startTime: new Date(`${dateStr}T${data.startTime}:00`).toISOString(),
                endTime: new Date(`${dateStr}T${data.endTime}:00`).toISOString(),
                roomIds: roomIds,
                organizerId: data.organizerId,
                participantCount: data.participants
            };

            const res = await axiosClient.put(`${API_URL}/${id}`, payload);
            if (res.success) {
                return { success: true, data: mapBookingToFrontend(res.data) };
            }
            return res;
        } catch (error) {
            return { success: false, message: error.response?.data?.message || 'Có lỗi sửa lịch' };
        }
    },

    // Cập nhật lịch họp 
    updateStatus: async (id, status) => {
        try {
            if (status === 'REJECTED') {
                return await axiosClient.post(`${API_URL}/${id}/reject`);
            } else if (status === 'APPROVED') {
                return await axiosClient.post(`${API_URL}/${id}/approve`);
            }
            return { success: false, message: 'Invalid status' };
        } catch (error) {
            return { success: false, message: error.response?.data?.message || 'Lỗi cập nhật' };
        }
    },

    // Hủy lịch họp
    delete: async (id) => {
        try {
            const res = await axiosClient.post(`${API_URL}/${id}/cancel`);
            return res;
        } catch (error) {
            return { success: false, message: error.response?.data?.message || 'Lỗi hủy lịch' };
        }
    },

    // Lấy danh sách lịch họp
    getAll: async (params = {}) => {
        try {
            const res = await axiosClient.get(API_URL, { params });
            if (res.success && res.data) {
                const mappedData = res.data.map(mapBookingToFrontend);

                let filtered = [...mappedData];

                if (params.search) {
                    const s = params.search.toLowerCase();
                    filtered = filtered.filter(b =>
                        (b.title && b.title.toLowerCase().includes(s)) ||
                        (b.organizer && b.organizer.toLowerCase().includes(s))
                    );
                }

                if (params.status) {
                    filtered = filtered.filter(b => b.status === params.status);
                }

                if (params.roomId) {
                    const rid = Number(params.roomId);
                    filtered = filtered.filter(b => b.roomIds.includes(rid) || b.roomId === rid);
                }

                if (params.date) {
                    const requestedDate = new Date(params.date).toISOString().split('T')[0];
                    filtered = filtered.filter(b => {
                        const bDate = new Date(b.date).toISOString().split('T')[0];
                        return bDate === requestedDate;
                    });
                }

                filtered.sort((a, b) => {
                    const dateCompare = new Date(a.date) - new Date(b.date);
                    if (dateCompare !== 0) return dateCompare;
                    return a.startTime.localeCompare(b.startTime);
                });

                const limit = params.limit || 10;
                const page = params.page || 1;
                const total = filtered.length;
                const start = (page - 1) * limit;
                const data = filtered.slice(start, start + limit);

                return {
                    success: true,
                    data,
                    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
                    allDataForCalendar: filtered
                };
            }
            return res;
        } catch (error) {
            return { success: false, message: 'Lỗi tải danh sách', data: [], allDataForCalendar: [] };
        }
    },

    // Lấy chi tiết lịch họp
    getById: async (id) => {
        try {
            const res = await axiosClient.get(`${API_URL}/${id}`);
            if (res.success) {
                return { success: true, data: mapBookingToFrontend(res.data) };
            }
            return res;
        } catch (error) {
            return { success: false, message: 'Không tìm thấy' };
        }
    }
};

export default meetingBookingService;
