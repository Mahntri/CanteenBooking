import React from 'react';
import PropTypes from 'prop-types';
import { FACILITIES, ROOM_STATUSES } from '../../services/meetingRoomService';
import './RoomTable.scss';

const RoomTable = ({ rooms, loading, onView, onEdit, onDelete, onToggleActive, onToggleMaintenance, onBook }) => {
    const getStatusBadge = (room) => {
        // Dùng status để hiển thị badge - INACTIVE = ngưng hoạt động
        const cfg = ROOM_STATUSES[room.status] || ROOM_STATUSES.AVAILABLE;
        return (
            <div className={`room-card-status-circle room-card-status-circle--${cfg.color}`}>
                <i className={cfg.icon} />
                <span>{cfg.label}</span>
            </div>
        );
    };

    const getFacilityChips = (facilityIds = []) =>
        facilityIds.map(id => {
            const f = FACILITIES.find(fac => fac.id === id);
            return f ? (
                <span key={id} className="room-card-facility-chip" title={f.name}>
                    <i className={f.icon} /> {f.name}
                </span>
            ) : null;
        });

    if (loading) {
        return (
            <div className="room-table-loading">
                <div className="room-table-loading__spinner" />
                <span>Đang tải dữ liệu...</span>
            </div>
        );
    }

    if (rooms.length === 0) {
        return (
            <div className="room-table-empty">
                <i className="ri-door-open-line" />
                <h4>Không tìm thấy phòng họp</h4>
                <p>Thử điều chỉnh bộ lọc hoặc thêm phòng mới</p>
            </div>
        );
    }

    return (
        <div className="room-card-grid">
            {rooms.map(room => (
                <div key={room.id} className={`room-card ${!room.isActive ? 'room-card--inactive' : ''}`}>
                    <div className="room-card__header">
                        <div className="room-card__title-box">
                            <h4 className="room-card__title" title={room.roomName || room.name}>{room.roomName || room.name}</h4>
                            <div className="room-card__location">
                                <i className="ri-map-pin-line" /> {room.location}
                            </div>
                        </div>
                        <div className="room-card__status-box">
                            {getStatusBadge(room)}
                        </div>
                    </div>

                    <div className="room-card__body">
                        <div className="room-card__capacity-box">
                            <i className="ri-group-line room-card__capacity-icon" />
                            <div>
                                <span className="room-card__capacity-label">Sức chứa</span>
                                <div className="room-card__capacity-value">{room.capacity} người</div>
                            </div>
                        </div>

                        <div className="room-card__features">
                            <span className="room-card__section-label">Tiện nghi:</span>
                            <div className="room-card__facilities-list">
                                {getFacilityChips(room.amenities || room.facilities)}
                            </div>
                        </div>

                        <div className="room-card__desc-box">
                            <span className="room-card__section-label">Mô tả:</span>
                            <div className="room-card__desc-text">
                                {room.description || 'Không có mô tả'}
                            </div>
                        </div>
                    </div>

                    <div className="room-card__footer">
                        <button className="room-card-btn room-card-btn--book" onClick={() => onBook && onBook(room)} disabled={room.status !== 'AVAILABLE'}>
                            <i className="ri-calendar-event-line" /> Đặt phòng
                        </button>

                        <div className="room-card__actions-right">
                            <button
                                className="room-card-action-icon room-card-action-icon--view"
                                onClick={() => onView(room)}
                                title="Xem chi tiết"
                            >
                                <i className="ri-eye-line" />
                            </button>
                            {onEdit && (
                            <button
                                className="room-card-action-icon room-card-action-icon--edit"
                                onClick={() => onEdit(room)}
                                title="Chỉnh sửa"
                            >
                                <i className="ri-edit-line" />
                            </button>
                            )}
                            {onDelete && (
                            <button
                                className="room-card-action-icon room-card-action-icon--delete"
                                onClick={() => onDelete && onDelete(room)}
                                title="Xóa phòng"
                            >
                                <i className="ri-delete-bin-line" />
                            </button>
                            )}
                            {onToggleMaintenance && (
                            <button
                                className={`room-card-action-icon ${room.status === 'MAINTENANCE'
                                    ? 'room-card-action-icon--maintenance-active'
                                    : 'room-card-action-icon--maintenance'
                                    }`}
                                onClick={() => onToggleMaintenance && onToggleMaintenance(room)}
                                title={room.status === 'MAINTENANCE' ? 'Kết thúc bảo trì' : 'Bảo trì'}
                                disabled={room.status === 'INACTIVE'}
                            >
                                <i className="ri-tools-line" />
                            </button>
                            )}
                            {onToggleActive && (
                            <button
                                className={`room-card-action-icon ${room.status === 'INACTIVE' ? 'room-card-action-icon--activate' : 'room-card-action-icon--deactivate'}`}
                                onClick={() => onToggleActive(room)}
                                title={room.status === 'INACTIVE' ? 'Kích hoạt' : 'Ngưng hoạt động'}
                            >
                                <i className={room.status === 'INACTIVE' ? 'ri-checkbox-circle-line' : 'ri-forbid-line'} />
                            </button>
                            )}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

RoomTable.propTypes = {
    rooms: PropTypes.array.isRequired,
    loading: PropTypes.bool.isRequired,
    onView: PropTypes.func.isRequired,
    onEdit: PropTypes.func.isRequired,
    onDelete: PropTypes.func,
    onToggleActive: PropTypes.func.isRequired,
    onToggleMaintenance: PropTypes.func,
    onBook: PropTypes.func
};

export default RoomTable;
