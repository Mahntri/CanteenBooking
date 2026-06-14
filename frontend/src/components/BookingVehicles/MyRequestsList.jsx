import React, { useState, useMemo } from 'react';

const MyRequestsList = ({ bookings, currentUserId, onView, onEdit, onCancel }) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    const myBookings = useMemo(() => {
        return bookings.filter(b => b.booking_user_id === currentUserId);
    }, [bookings, currentUserId]);

    const filteredBookings = useMemo(() => {
        let result = myBookings.filter(b => {
            const searchLower = searchQuery.toLowerCase();
            const matchesSearch = !searchQuery ||
                b.booking_purpose.toLowerCase().includes(searchLower) ||
                b.booking_from_location.toLowerCase().includes(searchLower) ||
                b.booking_to_location.toLowerCase().includes(searchLower);

            const matchesStatus = statusFilter === 'all' || b.booking_status === statusFilter;

            return matchesSearch && matchesStatus;
        });

        return result.sort((a, b) => new Date(b.booking_created_at) - new Date(a.booking_created_at));
    }, [myBookings, searchQuery, statusFilter]);

    const getStatusInfo = (status) => {
        const statusMap = {
            pending: { label: 'Chờ duyệt', class: 'status-pending' },
            approved: { label: 'Đã duyệt', class: 'status-approved' },
            dispatched: { label: 'Đã phân xe', class: 'status-dispatched' },
            'in-progress': { label: 'Đang thực hiện', class: 'status-in-progress' },
            completed: { label: 'Hoàn thành', class: 'status-completed' },
            cancelled: { label: 'Đã hủy', class: 'status-cancelled' },
            rejected: { label: 'Từ chối', class: 'status-rejected' }
        };
        return statusMap[status] || { label: status, class: '' };
    };

    const canEdit = (booking) => ['pending', 'approved'].includes(booking.booking_status);
    const canCancel = (booking) => !['completed', 'cancelled'].includes(booking.booking_status);

    return (
        <div className="my-requests-list">
            <div className="list-header">
                <h2>Yêu cầu của tôi</h2>
                <div className="list-filters">
                    <div className="search-box">
                        <i className="ri-search-line"></i>
                        <input
                            type="text"
                            placeholder="Tìm kiếm..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <div className="status-filters">
                        {['all', 'pending', 'approved', 'dispatched', 'in-progress', 'completed', 'cancelled'].map(status => (
                            <button
                                key={status}
                                className={`filter-chip ${statusFilter === status ? 'active' : ''}`}
                                onClick={() => setStatusFilter(status)}
                            >
                                {status === 'all' ? 'Tất cả' : getStatusInfo(status).label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className="bookings-list">
                {filteredBookings.length === 0 ? (
                    <div className="empty-state-inline">
                        <i className="ri-inbox-line"></i>
                        <p>Không có yêu cầu nào</p>
                    </div>
                ) : (
                    filteredBookings.map(booking => {
                        const statusInfo = getStatusInfo(booking.booking_status);
                        return (
                            <div key={booking.id} className="booking-card">
                                <div className="booking-card-header">
                                    <div className="booking-id">{booking.booking_id}</div>
                                    <span className={`status-badge ${statusInfo.class}`}>
                                        {statusInfo.label}
                                    </span>
                                </div>
                                <h4 className="booking-purpose">{booking.booking_purpose}</h4>
                                <div className="booking-details">
                                    <div className="detail-row">
                                        <i className="ri-calendar-line"></i>
                                        <span>{booking.booking_departure_date} {booking.booking_departure_time}</span>
                                    </div>
                                    <div className="detail-row">
                                        <i className="ri-map-pin-line"></i>
                                        <span>{booking.booking_from_location}</span>
                                    </div>
                                    <div className="detail-row">
                                        <i className="ri-map-pin-2-fill"></i>
                                        <span>{booking.booking_to_location}</span>
                                    </div>
                                    <div className="detail-row">
                                        <i className="ri-group-line"></i>
                                        <span>{booking.booking_num_passengers} hành khách</span>
                                    </div>
                                    {booking.booking_vehicle_name && (
                                        <div className="detail-row">
                                            <i className="ri-car-line"></i>
                                            <span>{booking.booking_vehicle_name}</span>
                                        </div>
                                    )}
                                    {booking.booking_driver_name && (
                                        <div className="detail-row">
                                            <i className="ri-user-line"></i>
                                            <span>{booking.booking_driver_name}</span>
                                        </div>
                                    )}
                                </div>
                                <div className="booking-card-actions">
                                    <button className="btn-sm btn-secondary" onClick={() => onView(booking)}>
                                        <i className="ri-eye-line"></i>
                                        Xem
                                    </button>
                                    {canEdit(booking) && (
                                        <button className="btn-sm btn-primary" onClick={() => onEdit(booking)}>
                                            <i className="ri-edit-line"></i>
                                            Sửa
                                        </button>
                                    )}
                                    {canCancel(booking) && (
                                        <button className="btn-sm btn-danger" onClick={() => onCancel(booking)}>
                                            <i className="ri-close-circle-line"></i>
                                            Hủy
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
};

export default MyRequestsList;
