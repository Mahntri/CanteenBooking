import React, { useState, useEffect } from 'react';
import { Card, CardBody, Button, Input, Row, Col } from 'reactstrap';
import meetingBookingService from '../../services/meetingBookingService';
import { useToast } from '../Common/ToastNotification';
import Pagination from '../Common/Pagination';
import './BookingTabs.scss';

const ITEMS_PER_PAGE = 5;

const BookingList = ({ onUpdateStatus, onViewBooking, onEditBooking, onDeleteBooking, refreshTrigger }) => {
    const { toast } = useToast();

    
    const authUser = JSON.parse(localStorage.getItem('authUser') || '{}');
    const currentUserId = authUser.id || authUser.userId;
    const userRole = authUser.role?.code || authUser.role || '';
    const isAdmin = ['ADMIN', 'SUPERVISOR'].includes(userRole);

    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(false);

    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('');
    const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchBookings(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [search, status, refreshTrigger]);

    const fetchBookings = async (page = 1) => {
        setLoading(true);
        try {
            const res = await meetingBookingService.getAll({
                search,
                status,
                page,
                limit: ITEMS_PER_PAGE
            });

            if (res.success) {
                
                let displayData = res.data;
                setBookings(res.data);
                setPagination(res.pagination);
            }
        } catch (error) {
            toast.error('Lỗi khi tải danh sách đặt phòng');
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
    };

    const handlePageChange = (page) => {
        fetchBookings(page);
    };

    const getStatusConfig = (s) => {
        switch (s) {
            case 'APPROVED': return { class: 'status-approved', label: 'Đã duyệt', icon: 'ri-checkbox-circle-fill' };
            case 'REJECTED': return { class: 'status-rejected', label: 'Từ chối', icon: 'ri-close-circle-fill' };
            case 'CANCELLED': return { class: 'status-cancelled', label: 'Đã hủy', icon: 'ri-close-circle-fill' };
            default: return { class: 'status-pending', label: 'Chờ duyệt', icon: 'ri-time-fill' };
        }
    };

    const formatDate = (isoString) => {
        if (!isoString) return '';
        const date = new Date(isoString);
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    };

    return (
        <div className="booking-list-wrapper booking-calendar-wrapper">
            <Card className="border-0 shadow-sm rounded-4 mb-4">
                <CardBody className="p-4">
                    <Row className="g-3">
                        <Col md={8}>
                            <div className="position-relative">
                                <i className="ri-search-line position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                                <Input
                                    type="text"
                                    placeholder="Tìm kiếm đặt phòng (theo tiêu đề, người tổ chức)..."
                                    className="ps-5 py-2 rounded-3 border-2"
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                />
                            </div>
                        </Col>
                        <Col md={3}>
                            <Input
                                type="select"
                                className="py-2 rounded-3 border-2"
                                value={status}
                                onChange={e => setStatus(e.target.value)}
                            >
                                <option value="">Tất cả trạng thái</option>
                                <option value="PENDING">Chờ duyệt</option>
                                <option value="APPROVED">Đã duyệt</option>
                                <option value="REJECTED">Từ chối</option>
                                <option value="CANCELLED">Đã hủy</option>
                            </Input>
                        </Col>
                        <Col md={1}>
                            <Button
                                color="light"
                                className="w-100 h-100 py-2 rounded-3 text-muted border"
                                onClick={handleReset}
                                title="Làm mới"
                            >
                                <i className="ri-refresh-line"></i>
                            </Button>
                        </Col>
                    </Row>
                </CardBody>
            </Card>

            {loading ? (
                <div className="text-center py-5">
                    <div className="spinner-border text-primary" role="status"></div>
                    <p className="mt-2 text-muted">Đang tải dữ liệu từ hệ thống...</p>
                </div>
            ) : bookings.length === 0 ? (
                <Card className="border-0 shadow-sm rounded-4 text-center py-5">
                    <CardBody>
                        <div className="mx-auto mb-4 bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center" style={{ width: '100px', height: '100px' }}>
                            <i className="ri-file-search-line display-4 text-primary"></i>
                        </div>
                        <h4 className="fw-bold text-dark">Chưa có lịch đặt phòng nào</h4>
                        <p className="text-muted">Không tìm thấy dữ liệu phù hợp với bộ lọc hiện tại.</p>
                    </CardBody>
                </Card>
            ) : (
                <div className="bookings-container">
                    {bookings.map(booking => {
                        const st = getStatusConfig(booking.status);

                        return (
                            <Card key={booking.id} className="booking-item-card border-0 mb-4 shadow-sm p-2">
                                <CardBody>
                                    <div className="d-flex flex-column flex-md-row justify-content-between align-items-start mb-4">
                                        <div className="flex-grow-1">
                                            <h4 className="fw-bold mb-3">{booking.title}</h4>
                                            <div className="d-flex flex-wrap gap-4 text-muted mb-3">
                                                <div className="d-flex align-items-center">
                                                    <i className="ri-door-open-line text-primary fs-5 me-2"></i>
                                                    <span className="fw-semibold text-dark">{booking.roomName}</span>
                                                </div>
                                                <div className="d-flex align-items-center">
                                                    <i className="ri-calendar-line text-info fs-5 me-2"></i>
                                                    <span className="fw-semibold">{formatDate(booking.date)}</span>
                                                </div>
                                                <div className="d-flex align-items-center">
                                                    <i className="ri-time-line text-success fs-5 me-2"></i>
                                                    <span className="fw-semibold">{booking.startTime} - {booking.endTime}</span>
                                                </div>
                                            </div>
                                            <div className="d-flex align-items-center small text-secondary">
                                                <i className="ri-user-line me-2"></i> {booking.organizer}
                                            </div>
                                        </div>

                                        <div className="mt-3 mt-md-0 ms-md-4">
                                            <span className={`booking-status-badge ${st.class} px-4 py-2 fs-6`}>
                                                <i className={`${st.icon} me-1`}></i> {st.label}
                                            </span>
                                        </div>
                                    </div>

                                    {booking.notes && (
                                        <div className="booking-notes p-3 rounded-3 bg-light mb-4 text-muted small border">
                                            <span className="fw-bold d-block mb-1 text-uppercase" style={{ fontSize: '11px' }}>Ghi chú / Mô tả:</span>
                                            {booking.notes}
                                        </div>
                                    )}

                                    <div className="d-flex flex-wrap gap-2 border-top pt-4">
                                        
                                        {isAdmin && booking.status === 'PENDING' && (
                                            <>
                                                <Button color="success" className="px-4 py-2 rounded-3 fw-bold shadow-sm" onClick={() => onUpdateStatus(booking, 'APPROVED')}>
                                                    <i className="ri-check-line me-2"></i> Duyệt
                                                </Button>
                                                <Button color="danger" className="px-4 py-2 rounded-3 fw-bold shadow-sm" onClick={() => onUpdateStatus(booking, 'REJECTED')}>
                                                    <i className="ri-close-line me-2"></i> Từ chối
                                                </Button>
                                            </>
                                        )}

                                        
                                        <Button color="light" className="px-4 py-2 rounded-3 fw-bold text-primary border" onClick={() => onViewBooking(booking)}>
                                            <i className="ri-eye-line me-2"></i> Xem chi tiết
                                        </Button>

                                        
                                        {(isAdmin || booking.organizerId === currentUserId) && (
                                            <>
                                                {onEditBooking && booking.status !== 'REJECTED' && booking.status !== 'CANCELLED' && (
                                                    <Button color="light" className="px-4 py-2 rounded-3 fw-bold text-warning border" onClick={() => onEditBooking(booking)}>
                                                        <i className="ri-pencil-line me-2"></i> Sửa
                                                    </Button>
                                                )}
                                                <Button color="light" className="px-4 py-2 rounded-3 fw-bold text-danger border ms-auto" onClick={() => onDeleteBooking(booking)}>
                                                    <i className="ri-delete-bin-line me-2"></i> Hủy/Xóa
                                                </Button>
                                            </>
                                        )}
                                    </div>
                                </CardBody>
                            </Card>
                        );
                    })}

                    {pagination.totalPages > 1 && (
                        <div className="mt-4">
                            <Pagination
                                currentPage={pagination.page}
                                totalItems={pagination.total}
                                pageSize={ITEMS_PER_PAGE}
                                onPageChange={handlePageChange}
                            />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default BookingList;