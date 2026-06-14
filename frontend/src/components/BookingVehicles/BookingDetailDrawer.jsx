import React from 'react';

const BookingDetailDrawer = ({ isOpen, booking, onClose }) => {
    if (!isOpen || !booking) return null;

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

    const statusInfo = getStatusInfo(booking.booking_status);

    return (
        <>
            <div className="bv-drawer-overlay" onClick={onClose}></div>
            <div className="bv-drawer">
                <div className="bv-drawer-header">
                    <h2>Chi tiết yêu cầu</h2>
                    <button className="btn-icon" onClick={onClose} aria-label="Close">
                        <i className="ri-close-line"></i>
                    </button>
                </div>

                <div className="bv-drawer-content">
                    <div className="detail-section">
                        <div className="detail-header">
                            <span className="detail-id">{booking.booking_id}</span>
                            <span className={`status-badge ${statusInfo.class}`}>{statusInfo.label}</span>
                        </div>
                        <h3 className="detail-purpose">{booking.booking_purpose}</h3>
                    </div>

                    <div className="detail-section">
                        <h4>Thời gian</h4>
                        <div className="detail-item">
                            <i className="ri-calendar-event-line"></i>
                            <div>
                                <div className="detail-label">Khởi hành</div>
                                <div className="detail-value">{booking.booking_departure_date} lúc {booking.booking_departure_time}</div>
                            </div>
                        </div>
                        {booking.booking_return_date && (
                            <div className="detail-item">
                                <i className="ri-calendar-check-line"></i>
                                <div>
                                    <div className="detail-label">Trở về</div>
                                    <div className="detail-value">{booking.booking_return_date} lúc {booking.booking_return_time}</div>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="detail-section">
                        <h4>Lộ trình</h4>
                        <div className="detail-item">
                            <i className="ri-map-pin-line"></i>
                            <div>
                                <div className="detail-label">Điểm đi</div>
                                <div className="detail-value">{booking.booking_from_location}</div>
                            </div>
                        </div>
                        <div className="detail-item">
                            <i className="ri-map-pin-2-fill"></i>
                            <div>
                                <div className="detail-label">Điểm đến</div>
                                <div className="detail-value">{booking.booking_to_location}</div>
                            </div>
                        </div>
                        {booking.booking_stops && (
                            <div className="detail-item">
                                <i className="ri-map-pin-add-line"></i>
                                <div>
                                    <div className="detail-label">Điểm dừng</div>
                                    <div className="detail-value">{booking.booking_stops}</div>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="detail-section">
                        <h4>Thông tin chuyến đi</h4>
                        <div className="detail-item">
                            <i className="ri-user-line"></i>
                            <div>
                                <div className="detail-label">Người yêu cầu</div>
                                <div className="detail-value">{booking.booking_user_name} ({booking.booking_user_rank})</div>
                            </div>
                        </div>
                        <div className="detail-item">
                            <i className="ri-group-line"></i>
                            <div>
                                <div className="detail-label">Số hành khách</div>
                                <div className="detail-value">{booking.booking_num_passengers}</div>
                            </div>
                        </div>
                        <div className="detail-item">
                            <i className="ri-star-line"></i>
                            <div>
                                <div className="detail-label">Trưởng đoàn</div>
                                <div className="detail-value">{booking.booking_team_leader}</div>
                            </div>
                        </div>
                        {booking.booking_notes && (
                            <div className="detail-item">
                                <i className="ri-sticky-note-line"></i>
                                <div>
                                    <div className="detail-label">Ghi chú</div>
                                    <div className="detail-value">{booking.booking_notes}</div>
                                </div>
                            </div>
                        )}
                    </div>

                    {booking.booking_vehicle_name && (
                        <div className="detail-section">
                            <h4>Phân bổ</h4>
                            <div className="detail-item">
                                <i className="ri-car-line"></i>
                                <div>
                                    <div className="detail-label">Xe</div>
                                    <div className="detail-value">{booking.booking_vehicle_name}</div>
                                </div>
                            </div>
                            <div className="detail-item">
                                <i className="ri-user-3-line"></i>
                                <div>
                                    <div className="detail-label">Tài xế</div>
                                    <div className="detail-value">{booking.booking_driver_name}</div>
                                </div>
                            </div>
                            {booking.booking_assigned_at && (
                                <div className="detail-item">
                                    <i className="ri-time-line"></i>
                                    <div>
                                        <div className="detail-label">Thời gian phân bổ</div>
                                        <div className="detail-value">{new Date(booking.booking_assigned_at).toLocaleString('vi-VN')}</div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default BookingDetailDrawer;
