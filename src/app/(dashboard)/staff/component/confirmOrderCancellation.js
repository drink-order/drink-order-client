import Swal from "sweetalert2";

export async function confirmOrderCancellation(orderNumber) {
  const result = await Swal.fire({
    title: "Cancel order?",
    text: `Cancel order ${orderNumber || "N/A"}?`,
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#5D4435",
    confirmButtonText: "Yes, cancel order",
    cancelButtonText: "Keep order",
  });

  return result.isConfirmed;
}
