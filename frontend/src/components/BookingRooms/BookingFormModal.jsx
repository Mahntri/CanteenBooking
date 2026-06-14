import React, { useState, useEffect, useCallback } from 'react';
import { Modal, ModalBody, Button } from 'reactstrap';
import meetingRoomService, { FACILITIES } from '../../services/meetingRoomService';
import meetingBookingService from '../../services/meetingBookingService';
import userService from '../../services/userService';
import './BookingFormModal.scss';

const TIME_SLOTS = [];
for (let hour = 7; hour <= 20; hour++) {
    for (const minute of [0, 30]) {
        if (hour === 20 && minute === 30) break;
        TIME_SLOTS.push(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
    }
}

const BookingFormModal = ({ isOpen, toggle, room, onSave, editData = null, initialDate = '' }) => {
    const authUser = JSON.parse(localStorage.getItem('authUser') || '{}');
    const userRole = authUser.role?.code || authUser.role || '';
    const isAdminOrManager = ['ADMIN', 'SUPERVISOR'].includes(userRole);

    const [allRooms, setAllRooms] = useState([]);
    const [selectedRoomIds, setSelectedRoomIds] = useState([]);
    const [selectedRooms, setSelectedRooms] = useState([]);

    const [title, setTitle] = useState('');
    const [organizer, setOrganizer] = useState('');
    const [organizerId, setOrganizerId] = useState('');
    const [date, setDate] = useState('');
    const [startTime, setStartTime] = useState('');
    const [endTime, setEndTime] = useState('');
    const [participants, setParticipants] = useState('');
    const [notes, setNotes] = useState('');

    const [allEmployees, setAllEmployees] = useState([]);
    const [filteredEmployees, setFilteredEmployees] = useState([]);
    const [employeeSearch, setEmployeeSearch] = useState('');
    const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);

    const [dateBookings, setDateBookings] = useState([]);
    const [endTimeOptions, setEndTimeOptions] = useState([]);
    const [timeConflict, setTimeConflict] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        meetingRoomService.getAll({ limit: 100 }).then(res => {
            if (res.success) {
                setAllRooms(res.data.filter(r =>
                    r.isActive &&
                    r.status !== 'MAINTENANCE' &&
                    r.status !== 'INACTIVE'
                ));
            }
        });

        userService.getAll().then(res => {
            if (res.success) {
                setAllEmployees(res.data);
            }
        });
    }, []);

    useEffect(() => {
        if (!isOpen) return;
        if (editData) {
            setTitle(editData.title || '');
            setOrganizer(editData.organizer || '');
            setOrganizerId(editData.organizerId || '');
            setEmployeeSearch(editData.organizer || '');

            const d = new Date(editData.date);
            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            setDate(`${yyyy}-${mm}-${dd}`);

            setStartTime(editData.startTime || '');
            setEndTime(editData.endTime || '');
            setParticipants(editData.participants || '');
            setNotes(editData.notes || '');
            setSelectedRoomIds(editData.roomIds || (editData.roomId ? [editData.roomId] : []));
            setTimeConflict(null);
        } else {
            const today = new Date().toISOString().split('T')[0];
            const currentName = authUser.fullName || authUser.full_name || authUser.username || '';
            setTitle('');
            setOrganizer(isAdminOrManager ? '' : currentName);
            setOrganizerId(isAdminOrManager ? '' : (authUser.id || authUser.userId || ''));
            setEmployeeSearch(isAdminOrManager ? '' : currentName);
            setDate(initialDate || today);
            setStartTime('');
            setEndTime('');
            setParticipants('');
            setNotes('');
            setDateBookings([]);
            setEndTimeOptions([]);
            setTimeConflict(null);

            if (room) {
                setSelectedRoomIds([room.id]);
            } else {
                setSelectedRoomIds([]);
            }
        }
    }, [isOpen, room, editData, initialDate]);

    useEffect(() => {
        if (!selectedRoomIds.length) { setSelectedRooms([]); return; }
        const matched = allRooms.filter(r => selectedRoomIds.includes(r.id));
        setSelectedRooms(matched);
    }, [selectedRoomIds, allRooms]);

    const fetchDateBookings = useCallback(async (roomIds, dateStr) => {
        if (!roomIds.length || !dateStr) { setDateBookings([]); return; }
        try {
            const res = await meetingBookingService.getAll({ date: dateStr });
            if (res.success) {
                const approved = res.allDataForCalendar.filter(
                    b => b.status === 'APPROVED' &&
                        b.roomIds.some(rid => roomIds.includes(rid)) &&
                        (!editData || b.bookingId !== editData.bookingId)
                );
                setDateBookings(approved);
            }
        } catch {
            setDateBookings([]);
        }
    }, [editData]);

    useEffect(() => {
        if (!isOpen || !selectedRoomIds.length || !date) return;

        fetchDateBookings(selectedRoomIds, date);

        if (!editData) {
            setStartTime('');
            setEndTime('');
            setEndTimeOptions([]);
        }
        setTimeConflict(null);
    }, [selectedRoomIds, date, fetchDateBookings, isOpen, editData]);

    useEffect(() => {
        if (!startTime) {
            setEndTimeOptions([]);
            return;
        }
        const startIdx = TIME_SLOTS.indexOf(startTime);
        const options = [];
        let blocked = false;

        for (let i = startIdx + 1; i < TIME_SLOTS.length; i++) {
            const t = TIME_SLOTS[i];
            if (!blocked && isSlotBooked(TIME_SLOTS[i - 1])) {
                blocked = true;
            }
            options.push({ time: t, disabled: blocked });
        }
        setEndTimeOptions(options);
    }, [startTime, dateBookings]);

    useEffect(() => {
        if (!employeeSearch) {
            setFilteredEmployees([]);
            return;
        }
        const s = employeeSearch.toLowerCase();
        const filtered = allEmployees.filter(emp =>
            emp.fullName?.toLowerCase().includes(s) ||
            emp.employeeCode?.toLowerCase().includes(s)
        ).slice(0, 10);
        setFilteredEmployees(filtered);
    }, [employeeSearch, allEmployees]);

    const employeePickerRef = React.useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (employeePickerRef.current && !employeePickerRef.current.contains(event.target)) {
                setShowEmployeeDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectEmployee = (emp) => {
        setOrganizer(emp.fullName);
        setOrganizerId(emp.id);
        setEmployeeSearch(emp.fullName);
        setShowEmployeeDropdown(false);
    };

    const isSlotBooked = useCallback((slotTime) => {
        return dateBookings.some(
            b => slotTime >= b.startTime && slotTime <= b.endTime
        );
    }, [dateBookings]);

    const handleStartTimeChange = (val) => {
        setStartTime(val);
        setEndTime('');
        setTimeConflict(null);
    };

    const handleEndTimeChange = (val) => {
        setEndTime(val);
        if (!startTime || !val) { setTimeConflict(null); return; }

        const conflicts = dateBookings.filter(b =>
            (startTime >= b.startTime && startTime < b.endTime) ||
            (val > b.startTime && val <= b.endTime) ||
            (startTime <= b.startTime && val >= b.endTime)
        );
        setTimeConflict(conflicts.length > 0 ? conflicts : null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!title || selectedRoomIds.length === 0 || !date || !startTime || !endTime || !organizer) {
            if (!organizer) setShowEmployeeDropdown(true);
            return;
        }
        if (timeConflict) return;

        setSubmitting(true);
        const bookingData = {
            ...(editData && { bookingId: editData.bookingId }),
            title,
            roomIds: selectedRoomIds,
            date: new Date(date + 'T00:00:00').toISOString(),
            startTime,
            endTime,
            organizer,
            organizerId,
            participants: Number(participants) || 1,
            notes,
        };

        const success = await onSave(bookingData);
        setSubmitting(false);
        if (success) toggle();
    };

    const toggleRoom = (roomId) => {
        setSelectedRoomIds(prev =>
            prev.includes(roomId)
                ? prev.filter(id => id !== roomId)
                : [...prev, roomId]
        );
    };

    const today = new Date().toISOString().split('T')[0];
    const maxCapacity = selectedRooms.reduce((sum, r) => sum + (r.capacity || 0), 0);

    return (
        <Modal
            isOpen={isOpen}
            toggle={toggle}
            size="lg"
            className="booking-form-modal"
            backdrop="static"
            centered
        >
            <ModalBody className="p-0">
                <div className="bfm-header">
                    <div className="bfm-header__icon">
                        <i className="ri-calendar-event-fill" />
                    </div>
                    <div className="bfm-header__text">
                        <h4>{editData ? 'Cập nhật phòng họp' : 'Đặt phòng họp'}</h4>
                        <p>{editData ? 'Chỉnh sửa thông tin lịch họp' : 'Điền thông tin để tạo lịch họp mới'}</p>
                    </div>
                    <button className="bfm-header__close" onClick={toggle} type="button">
                        <i className="ri-close-line" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="bfm-body">
                    <div className="bfm-field">
                        <label className="bfm-label">
                            <i className="ri-building-2-line" /> {selectedRoomIds.length > 0 ? 'Phòng họp đã chọn' : 'Chọn các phòng họp'} <span>*</span>
                        </label>
                        <div className="bfm-room-selection-grid">
                            {allRooms.map(r => (
                                <div
                                    key={r.id}
                                    className={`bfm-room-item ${selectedRoomIds.includes(r.id) ? 'active' : ''}`}
                                    onClick={() => toggleRoom(r.id)}
                                >
                                    <div className="bfm-room-item__check">
                                        <i className={selectedRoomIds.includes(r.id) ? "ri-checkbox-fill" : "ri-checkbox-blank-line"} />
                                    </div>
                                    <div className="bfm-room-item__info">
                                        <div className="bfm-room-item__name">{r.roomName} <small className="text-muted">({r.roomCode})</small></div>
                                        <div className="bfm-room-item__meta">
                                            {r.capacity} người · {r.building}{r.floor ? ` - Tầng ${r.floor}` : ''}
                                            {r.location ? ` (${r.location})` : ''}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {selectedRooms.length > 0 && (
                        <div className="bfm-selected-rooms-list">
                            <div className="bfm-sub-title">Phòng đã chọn ({selectedRooms.length})</div>
                            <div className="bfm-room-cards-container">
                                {selectedRooms.map(room => (
                                    <div key={room.id} className="bfm-room-card bfm-room-card--mini">
                                        <div className="bfm-room-card__left">
                                            <div className="bfm-room-card__icon">
                                                <i className="ri-building-2-line" />
                                            </div>
                                            <div>
                                                <div className="bfm-room-card__name">{room.roomName || room.name}</div>
                                                <div className="bfm-room-card__meta">
                                                    <span><i className="ri-map-pin-line" /> {room.location}</span>
                                                    <span><i className="ri-group-line" /> {room.capacity} người</span>
                                                </div>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            className="bfm-room-card__remove"
                                            onClick={() => toggleRoom(room.id)}
                                        >
                                            <i className="ri-close-line" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="bfm-field">
                        <label className="bfm-label">
                            <i className="ri-file-text-line" /> Tiêu đề cuộc họp <span>*</span>
                        </label>
                        <input
                            className="bfm-input"
                            type="text"
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            placeholder="VD: Họp ban giám đốc, Sprint Planning..."
                            required
                        />
                    </div>

                    <div className="bfm-field">
                        <label className="bfm-label">
                            <i className="ri-user-line" /> Người tổ chức <span>*</span>
                        </label>
                        <div className="bfm-employee-picker" ref={employeePickerRef}>
                            <input
                                className={`bfm-input ${showEmployeeDropdown ? 'bfm-input--active' : ''} ${(editData || !isAdminOrManager) ? 'bfm-input--disabled' : ''}`}
                                type="text"
                                value={employeeSearch}
                                onChange={e => {
                                    if (editData || !isAdminOrManager) return;
                                    setEmployeeSearch(e.target.value);
                                    setShowEmployeeDropdown(true);
                                }}
                                onFocus={() => {
                                    if (!editData && isAdminOrManager) setShowEmployeeDropdown(true);
                                }}
                                placeholder={(editData || !isAdminOrManager) ? "" : "Tìm theo tên hoặc mã nhân viên..."}
                                required
                                readOnly={!!editData || !isAdminOrManager}
                            />
                            {showEmployeeDropdown && !editData && isAdminOrManager && (
                                <div className="bfm-employee-dropdown">
                                    {filteredEmployees.length > 0 ? (
                                        filteredEmployees.map(emp => (
                                            <div
                                                key={emp.id}
                                                className="bfm-employee-item"
                                                onClick={() => selectEmployee(emp)}
                                            >
                                                <div className="bfm-employee-item__info">
                                                    <div className="bfm-employee-item__name">{emp.fullName}</div>
                                                    <div className="bfm-employee-item__code">{emp.employeeCode} · {emp.department?.name || 'Không có phòng ban'}</div>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="bfm-employee-dropdown__empty">
                                            {employeeSearch ? 'Không tìm thấy nhân viên' : 'Nhập để tìm kiếm...'}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="bfm-field">
                        <label className="bfm-label">
                            <i className="ri-calendar-line" /> Ngày họp <span>*</span>
                        </label>
                        <input
                            className="bfm-input"
                            type="date"
                            value={date}
                            min={today}
                            onChange={e => setDate(e.target.value)}
                            required
                        />
                    </div>

                    {date && (
                        <div className="bfm-time-section">
                            <label className="bfm-label">
                                <i className="ri-time-line" /> Chọn giờ họp <span>*</span>
                            </label>
                            <div className="bfm-time-row">
                                <div className="bfm-time-col">
                                    <label className="bfm-sub-label">Giờ bắt đầu</label>
                                    <select
                                        className="bfm-select"
                                        value={startTime}
                                        onChange={e => handleStartTimeChange(e.target.value)}
                                        required
                                    >
                                        <option value="">Chọn giờ</option>
                                        {TIME_SLOTS.map(t => {
                                            const booked = isSlotBooked(t);
                                            return (
                                                <option key={t} value={t} disabled={booked}>
                                                    {t}{booked ? ' (Đã đặt)' : ''}
                                                </option>
                                            );
                                        })}
                                    </select>
                                </div>

                                <div className="bfm-time-arrow">
                                    <i className="ri-arrow-right-line" />
                                </div>

                                <div className="bfm-time-col">
                                    <label className="bfm-sub-label">Giờ kết thúc</label>
                                    <select
                                        className="bfm-select"
                                        value={endTime}
                                        onChange={e => handleEndTimeChange(e.target.value)}
                                        required
                                        disabled={!startTime}
                                    >
                                        <option value="">Chọn giờ</option>
                                        {endTimeOptions.map(({ time, disabled }) => (
                                            <option key={time} value={time} disabled={disabled}>
                                                {time}{disabled ? ' (Trùng lịch)' : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {startTime && endTime && !timeConflict && (
                                <div className="bfm-duration">
                                    <i className="ri-timer-line" />
                                    Thời lượng: {(() => {
                                        const [sh, sm] = startTime.split(':').map(Number);
                                        const [eh, em] = endTime.split(':').map(Number);
                                        const mins = (eh * 60 + em) - (sh * 60 + sm);
                                        return mins >= 60
                                            ? `${Math.floor(mins / 60)}h${mins % 60 > 0 ? ` ${mins % 60}p` : ''}`
                                            : `${mins} phút`;
                                    })()}
                                </div>
                            )}

                            {timeConflict && (
                                <div className="bfm-conflict">
                                    <i className="ri-error-warning-line" />
                                    <div>
                                        <div className="bfm-conflict__title">Trùng lịch!</div>
                                        <div className="bfm-conflict__detail">
                                            Trùng với: {timeConflict.map(b =>
                                                `${b.title} [${b.roomName}] (${b.startTime}–${b.endTime})`
                                            ).join(', ')}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {dateBookings.length > 0 && (
                                <div className="bfm-booked-legend">
                                    <i className="ri-information-line" />
                                    <span>Lịch đã đặt trong ngày:</span>
                                    {dateBookings.map(b => (
                                        <span key={b.id} className="bfm-booked-chip">
                                            {b.startTime}–{b.endTime}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    <div className="bfm-field">
                        <label className="bfm-label">
                            <i className="ri-group-line" /> Số người tham gia <span>*</span>
                        </label>
                        <input
                            className="bfm-input"
                            type="number"
                            value={participants}
                            onChange={e => setParticipants(e.target.value)}
                            min={1}
                            max={maxCapacity || 999}
                            required
                        />
                        {maxCapacity > 0 && (
                            <div className="bfm-hint">
                                Tổng sức chứa: {maxCapacity} người
                            </div>
                        )}
                    </div>

                    <div className="bfm-field">
                        <label className="bfm-label">
                            <i className="ri-chat-1-line" /> Ghi chú
                        </label>
                        <textarea
                            className="bfm-input bfm-textarea"
                            value={notes}
                            onChange={e => setNotes(e.target.value)}
                            rows={3}
                            placeholder="Yêu cầu chuẩn bị thiết bị, teabreak, sắp xếp phòng..."
                        />
                    </div>

                    <div className="bfm-footer">
                        <Button type="button" color="light" onClick={toggle} className="bfm-btn bfm-btn--cancel">
                            Hủy bỏ
                        </Button>
                        <button
                            type="submit"
                            className="bfm-btn bfm-btn--submit"
                            disabled={submitting || !!timeConflict}
                        >
                            {submitting
                                ? <><span className="bfm-spinner" /> Đang xử lý...</>
                                : <><i className={editData ? "ri-save-line" : "ri-calendar-check-line"} /> {editData ? 'Lưu thay đổi' : 'Xác nhận đặt phòng'}</>
                            }
                        </button>
                    </div>
                </form>
            </ModalBody>
        </Modal>
    );
};

export default BookingFormModal;
