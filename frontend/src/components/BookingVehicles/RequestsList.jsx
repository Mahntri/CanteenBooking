import React, { useState, useMemo } from 'react';

const RequestsList = ({ bookings, onAssign, onView }) => {
    const [filter, setFilter] = useState('all');

    const filteredBookings = useMemo(() => {
        let result = [...bookings];

        if (filter === 'approved') {
            result = result.filter(b => b.booking_status === 'approved' && !b.booking_driver_id);
        } else if (filter === 'high-priority') {
            result = result.filter(b => b.booking_priority >= 120);
        }

        return result.sort((a, b) => b.booking_priority - a.booking_priority);
    }, [bookings, filter]);

    const getPriorityLabel = (priority) => {
        if (priority >= 150) return { label: 'Rất cao', class: 'priority-critical' };
        if (priority >= 120) return { label: 'Cao', class: 'priority-high' };
        if (priority >= 100) return { label: 'Trung bình', class: 'priority-medium' };
        return { label: 'Thấp', class: 'priority-low' };
    };

    const getStatusInfo = (status) => {
        const statusMap = {
            pending: { label: 'Chờ duyệt', class: 'status-pending' },
            approved: { label: 'Đã duyệt', class: 'status-approved' },
            dispatched: { label: 'Đã phân xe', class: 'status-dispatched' },
            'in-progress': { label: 'Đang thực hiện', class: 'status-in-progress' },
            completed: { label: 'Hoàn thành', class: 'status-completed' },
            cancelled: { label: 'Đã hủy', class: 'status-cancelled' }
        };
        return statusMap[status] || { label: status, class: '' };
    };

    return (
        <div className="requests-list">
            <div className="list-controls">
                <div className="filter-group">
                    <button
                        className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
                        onClick={() => setFilter('all')}
                    >
                        Tất cả
                    </button>
                    <button
                        className={`filter-btn ${filter === 'approved' ? 'active' : ''}`}
                        onClick={() => setFilter('approved')}
                    >
                        Chờ phân xe
                    </button>
                    <button
                        className={`filter-btn ${filter === 'high-priority' ? 'active' : ''}`}
                        onClick={() => setFilter('high-priority')}
                    >
                        Ưu tiên cao
                    </button>
                </div>
            </div>

            <div className="requests-table">
                {filteredBookings.length === 0 ? (
                    <div className="empty-state-inline">
                        <i className="ri-inbox-line"></i>
                        <p>Không có yêu cầu nào</p>
                    </div>
                ) : (
                    <table>
                        <thead>
                            <tr>
                                <th>Mã</th>
                                <th>Người yêu cầu</th>
                                <th>Lộ trình</th>
                                <th>Thời gian</th>
                                <th>SL khách</th>
                                <th>Ưu tiên</th>
                                <th>Trạng thái</th>
                                <th>Thao tác</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredBookings.map(booking => {
                                const priorityInfo = getPriorityLabel(booking.booking_priority);
                                const statusInfo = getStatusInfo(booking.booking_status);
                                const canAssign = booking.booking_status === 'approved' && !booking.booking_driver_id;

                                return (
                                    <tr key={booking.id}>
                                        <td className="td-id">{booking.booking_id}</td>
                                        <td>
                                            <div className="user-cell">
                                                <div className="user-name">{booking.booking_user_name}</div>
                                                <div className="user-rank">{booking.booking_user_rank}</div>
                                            </div>
                                        </td>
                                        <td>
                                            <div className="route-cell">
                                                <div className="route-from">{booking.booking_from_location}</div>
                                                <i className="ri-arrow-right-line"></i>
                                                <div className="route-to">{booking.booking_to_location}</div>
                                            </div>
                                        </td>
                                        <td>
                                            <div className="time-cell">
                                                <div>{booking.booking_departure_date}</div>
                                                <div className="time-value">{booking.booking_departure_time}</div>
                                            </div>
                                        </td>
                                        <td className="td-center">{booking.booking_num_passengers}</td>
                                        <td>
                                            <span className={`priority-badge ${priorityInfo.class}`}>
                                                {priorityInfo.label} ({booking.booking_priority})
                                            </span>
                                        </td>
                                        <td>
                                            <span className={`status-badge ${statusInfo.class}`}>
                                                {statusInfo.label}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="actions-cell">
                                                <button className="btn-icon" onClick={() => onView(booking)} aria-label="View details">
                                                    <i className="ri-eye-line"></i>
                                                </button>
                                                {canAssign && (
                                                    <button className="btn-sm btn-primary" onClick={() => onAssign(booking)}>
                                                        <i className="ri-car-line"></i>
                                                        Phân xe
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default RequestsList;
